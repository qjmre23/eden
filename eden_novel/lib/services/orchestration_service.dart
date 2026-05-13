import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:sqflite/sqflite.dart';
import 'package:uuid/uuid.dart';

import '../core/orchestration_presets.dart';
import '../core/utils.dart';
import '../database/database_helper.dart';
import '../parsers/narrative_parser.dart';
import 'chapter_service.dart';
import 'memory_service.dart';
import 'model_service.dart';
import 'portrait_service.dart';
import 'preset_manager.dart';
import 'progression_service.dart';
import 'validation_service.dart';
import 'world_state_service.dart';

/// End-to-end scene generation: presets + memory + world → model → parsers → persistence.
class OrchestrationService {
  OrchestrationService({
    required DatabaseHelper db,
    required ModelService model,
    required PresetManager presets,
    required WorldStateService world,
    required MemoryService memory,
    required ProgressionService progression,
    required ChapterService chapterService,
    required ValidationService validation,
    required PortraitService portrait,
  })  : _db = db,
        _model = model,
        _presets = presets,
        _world = world,
        _memory = memory,
        _progression = progression,
        _chapter = chapterService,
        _validation = validation,
        _portrait = portrait;

  final DatabaseHelper _db;
  final ModelService _model;
  final PresetManager _presets;
  final WorldStateService _world;
  final MemoryService _memory;
  final ProgressionService _progression;
  final ChapterService _chapter;
  final ValidationService _validation;
  final PortraitService _portrait;
  final _uuid = const Uuid();

  Future<ParsedScene> runScene({
    required String novelId,
    required String timelineId,
    required String genre,
    required String userAction,
  }) async {
    final ws = await _world.load(novelId, timelineId);
    if (!_validation.validateWorldState(ws)) {
      debugPrint(
        'OrchestrationService: world_state failed validation; clearing conflicting registry.',
      );
      ws['character_metadata_registry'] = <String, dynamic>{};
      await _world.save(novelId, timelineId, ws);
    }
    final mem = await _memory.rankedSceneSummaries(
      novelId: novelId,
      timelineId: timelineId,
      worldHint: ws,
      outputLimit: 8,
      poolSize: 42,
    );
    final rel = await _memory.relationshipSummaries(novelId: novelId, limit: 10);
    final presetBlock =
        _presets.stackPresets(OrchestrationPresets.sceneStack(genre));
    final prog = await _progression.loadOrInit(novelId, genre);
    final prompt = '''
$presetBlock

WORLD_STATE_JSON:
${jsonEncode(ws)}

PROGRESSION_JSON:
${jsonEncode(prog)}

RANKED_MEMORY_SUMMARIES (salience + recency + drama heuristics; local-only):
${mem.join('\n')}

RELATIONSHIP_NOTES:
${rel.join('\n')}

USER_ACTION:
$userAction

Produce the next scene using Eden markup tags.
Support multiple speakers, narrator lines, and interaction_mode changes.
''';
    final raw = await _model.complete(prompt, maxTokens: 1024);
    final parsed = NarrativeParser.parseScene(raw);

    final sceneId = _uuid.v4();
    final newCharUids = await _applyNewCharacters(
      novelId: novelId,
      genre: genre,
      parsed: parsed,
    );
    await _applyTagEvents(
      novelId: novelId,
      timelineId: timelineId,
      genre: genre,
      parsed: parsed,
    );
    await _insertScene(
      sceneId: sceneId,
      novelId: novelId,
      timelineId: timelineId,
      raw: raw,
      parsed: parsed,
    );
    await _memory.addSceneSummary(
      novelId: novelId,
      timelineId: timelineId,
      summary: raw.length > 400 ? raw.substring(0, 400) : raw,
    );
    await _linkNewCharactersToScene(
      novelId: novelId,
      sceneId: sceneId,
      uids: newCharUids,
    );
    await _postSceneWorldUpdate(
      novelId: novelId,
      timelineId: timelineId,
      genre: genre,
      parsed: parsed,
    );
    return parsed;
  }

  Future<List<String>> _applyNewCharacters({
    required String novelId,
    required String genre,
    required ParsedScene parsed,
  }) async {
    final bundle = rootBundle;
    final uids = <String>[];
    for (final ev in parsed.events) {
      if (ev.kind != 'new_character') continue;
      final name = ev.payload?.trim();
      if (name == null || name.isEmpty) continue;
      final uid = 'char_${_uuid.v4()}';
      uids.add(uid);
      await _portrait.assignPortrait(
        bundle: bundle,
        novelId: novelId,
        characterUid: uid,
        role: 'side_characters',
        gender: 'unknown',
        genre: genre,
        displayName: name,
      );
    }
    return uids;
  }

  Future<void> _linkNewCharactersToScene({
    required String novelId,
    required String sceneId,
    required List<String> uids,
  }) async {
    if (uids.isEmpty) return;
    final db = await _db.database;
    for (final uid in uids) {
      await db.update(
        'characters',
        {'first_seen_scene_id': sceneId},
        where: 'novel_id = ? AND uid = ?',
        whereArgs: [novelId, uid],
      );
    }
  }

  Future<void> _applyTagEvents({
    required String novelId,
    required String timelineId,
    required String genre,
    required ParsedScene parsed,
  }) async {
    final db = await _db.database;
    for (final ev in parsed.events) {
      switch (ev.kind) {
        case 'character_update':
          await _applyCharacterUpdate(db, novelId, ev.payload);
          break;
        case 'relationship_update':
          await _applyRelationshipUpdate(db, novelId, ev.payload);
          break;
        case 'world_event':
          await _appendWorldList(
            novelId,
            timelineId,
            'world_events',
            ev.payload ?? '',
          );
          break;
        case 'faction_change':
          await _applyFactionChange(novelId, timelineId, ev.payload);
          break;
        case 'skill_unlock':
          await _applySkillUnlock(db, novelId, genre, ev.payload);
          break;
        default:
          break;
      }
    }
  }

  Future<void> _applyCharacterUpdate(
    Database db,
    String novelId,
    String? payload,
  ) async {
    if (payload == null || payload.isEmpty) return;
    var rest = payload;
    if (rest.startsWith('character_update:')) {
      rest = rest.substring('character_update:'.length);
    }
    final idx = rest.indexOf(':');
    if (idx <= 0) return;
    final uid = rest.substring(0, idx);
    final rest2 = rest.substring(idx + 1);
    final idx2 = rest2.indexOf(':');
    if (idx2 <= 0) return;
    final field = rest2.substring(0, idx2).trim();
    final valueRaw = rest2.substring(idx2 + 1).trim();
    if (uid.isEmpty || field.isEmpty) return;

    const columnByField = {
      'display_name': 'display_name',
      'gender': 'gender',
      'role_tag': 'role_tag',
    };
    final col = columnByField[field];
    if (col != null) {
      await db.update(
        'characters',
        {col: valueRaw},
        where: 'novel_id = ? AND uid = ?',
        whereArgs: [novelId, uid],
      );
      return;
    }

    final rows = await db.query(
      'characters',
      columns: ['metadata_json'],
      where: 'novel_id = ? AND uid = ?',
      whereArgs: [novelId, uid],
      limit: 1,
    );
    if (rows.isEmpty) return;
    final meta = safeJsonDecode(rows.first['metadata_json'] as String? ?? '{}');
    meta[field] = valueRaw;
    await db.update(
      'characters',
      {'metadata_json': jsonEncode(meta)},
      where: 'novel_id = ? AND uid = ?',
      whereArgs: [novelId, uid],
    );
  }

  Future<void> _applyRelationshipUpdate(
    Database db,
    String novelId,
    String? payload,
  ) async {
    if (payload == null || payload.isEmpty) return;
    var rest = payload;
    if (rest.startsWith('relationship_update:')) {
      rest = rest.substring('relationship_update:'.length);
    }
    final parts = rest.split(':');
    if (parts.length < 3) return;
    final uidA = parts[0].trim();
    final relType = parts[1].trim();
    final value = double.tryParse(parts[2].trim()) ?? 0.0;
    final notes =
        parts.length > 3 ? parts.sublist(3).join(':').trim() : null;
    await db.insert('character_relationships', {
      'id': _uuid.v4(),
      'novel_id': novelId,
      'char_a': uidA,
      'char_b': 'player',
      'rel_type': relType,
      'value': value,
      'notes': notes,
    });
  }

  Future<void> _appendWorldList(
    String novelId,
    String timelineId,
    String listKey,
    String item,
  ) async {
    final ws = await _world.load(novelId, timelineId);
    final list = List<String>.from(
      (ws[listKey] as List?)?.map((e) => e.toString()) ?? const [],
    );
    final t = item.trim();
    if (t.isNotEmpty && !list.contains(t)) {
      list.add(t);
      ws[listKey] = list;
      await _world.save(novelId, timelineId, ws);
    }
  }

  Future<void> _applyFactionChange(
    String novelId,
    String timelineId,
    String? payload,
  ) async {
    if (payload == null || payload.isEmpty) return;
    var rest = payload;
    if (rest.startsWith('faction_change:')) {
      rest = rest.substring('faction_change:'.length);
    }
    final idx = rest.lastIndexOf(':');
    if (idx <= 0) return;
    final name = rest.substring(0, idx).trim();
    final value = rest.substring(idx + 1).trim();
    if (name.isEmpty) return;
    final ws = await _world.load(novelId, timelineId);
    final factions = List<String>.from(
      (ws['active_factions'] as List?)?.map((e) => e.toString()) ?? const [],
    );
    final entry = '$name=$value';
    if (!factions.contains(entry)) {
      factions.add(entry);
      ws['active_factions'] = factions;
      await _world.save(novelId, timelineId, ws);
    }
  }

  Future<void> _applySkillUnlock(
    Database db,
    String novelId,
    String genre,
    String? payload,
  ) async {
    var name = (payload ?? '').trim();
    if (name.startsWith('skill_unlock:')) {
      name = name.substring('skill_unlock:'.length).trim();
    }
    if (name.isEmpty) return;
    final data = await _progression.generateSkillViaModel(genre);
    final desc = data['description'] as String? ?? 'Unlocked during the story.';
    final rarity = data['rarity'] as String? ?? 'common';
    final hint = data['evolution_hint'] as String? ?? '';
    final effects = data['effects'];
    await db.insert('skill_registry', {
      'id': _uuid.v4(),
      'novel_id': novelId,
      'skill_name': name,
      'description': desc,
      'effects_json':
          effects is List ? jsonEncode(effects) : '[]',
      'rarity': rarity,
      'evolution_hint': hint,
      'source': 'tag_skill_unlock',
    });
  }

  Future<void> _insertScene({
    required String sceneId,
    required String novelId,
    required String timelineId,
    required String raw,
    required ParsedScene parsed,
  }) async {
    final db = await _db.database;
    final idx = Sqflite.firstIntValue(await db.rawQuery(
          'SELECT COUNT(*) FROM scenes WHERE novel_id = ? AND timeline_id = ?',
          [novelId, timelineId],
        )) ??
        0;
    await db.insert('scenes', {
      'id': sceneId,
      'novel_id': novelId,
      'timeline_id': timelineId,
      'chapter_id': null,
      'raw_output': raw,
      'parsed_json': jsonEncode(_parsedSummary(parsed)),
      'scene_index': idx,
      'created_at': DateTime.now().millisecondsSinceEpoch,
    });
  }

  Future<void> _postSceneWorldUpdate({
    required String novelId,
    required String timelineId,
    required String genre,
    required ParsedScene parsed,
  }) async {
    final ws = await _world.load(novelId, timelineId);
    var curScene = (ws['current_scene'] as num?)?.toInt() ?? 0;
    var since = (ws['scene_count_since_chapter'] as num?)?.toInt() ?? 0;
    var chapter = (ws['current_chapter'] as num?)?.toInt() ?? 1;
    curScene++;
    since++;

    var genChapter = parsed.chapterEnd == true;
    if (genChapter) {
      since = 0;
      chapter++;
    } else if (since >= 10) {
      genChapter = true;
      since = 0;
      chapter++;
    }

    ws['current_scene'] = curScene;
    ws['scene_count_since_chapter'] = since;
    ws['current_chapter'] = chapter;

    final loc = parsed.location?.trim();
    if (loc != null && loc.isNotEmpty) {
      ws['current_location'] = loc;
      final locs = List<String>.from(
        (ws['established_locations'] as List?)?.map((e) => e.toString()) ??
            const [],
      );
      if (!locs.contains(loc)) {
        locs.add(loc);
        ws['established_locations'] = locs;
      }
    }

    await _world.save(novelId, timelineId, ws);

    if (genChapter) {
      await _chapter.generateFromSummaries(
        novelId: novelId,
        timelineId: timelineId,
        summaries: await _memory.lastSceneSummaries(
          novelId: novelId,
          timelineId: timelineId,
          limit: 10,
        ),
      );
    }
  }

  Map<String, dynamic> _parsedSummary(ParsedScene p) => {
        'interaction': p.interactionMode.name,
        'location': p.location,
        'choiceCount': p.choices.length,
        'levelUp': p.levelUp,
        'pilotPause': p.pilotPause,
        'chapterEnd': p.chapterEnd,
        'segmentCount': p.segments.length,
      };
}
