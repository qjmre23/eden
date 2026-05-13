import 'dart:math';

import 'package:flutter/services.dart';
import 'package:sqflite/sqflite.dart';
import 'package:uuid/uuid.dart';

import '../core/utils.dart';
import '../database/database_helper.dart';

/// Assigns bundled portrait assets per novel/character; persists in SQLite.
class PortraitService {
  PortraitService(this._db);

  final DatabaseHelper _db;
  final _uuid = const Uuid();
  final _rand = Random.secure();

  static String placeholderForGender(String? gender) {
    final g = (gender ?? '').toLowerCase();
    if (g == 'male' || g == 'm') return 'assets/ui/placeholder_male.png';
    if (g == 'female' || g == 'f') return 'assets/ui/placeholder_female.png';
    return 'assets/ui/placeholder_unknown.png';
  }

  Future<List<String>> _pngPoolForGenreRole(
    AssetBundle bundle,
    String genre,
    String roleFolder,
  ) async {
    final prefix = 'assets/genres/$genre/$roleFolder/';
    final keys = await _assetKeys(bundle);
    return keys
        .where((k) => k.startsWith(prefix) && k.toLowerCase().endsWith('.png'))
        .toList();
  }

  Future<List<String>> _assetKeys(AssetBundle bundle) async {
    try {
      final manifest = await AssetManifest.loadFromAssetBundle(bundle);
      return manifest.listAssets();
    } catch (_) {
      return const [];
    }
  }

  Future<String> assignPortrait({
    required AssetBundle bundle,
    required String novelId,
    required String characterUid,
    required String role,
    required String gender,
    required String genre,
    String? displayName,
  }) async {
    final db = await _db.database;
    final existing = await db.query(
      'characters',
      columns: ['portrait_path'],
      where: 'novel_id = ? AND uid = ?',
      whereArgs: [novelId, characterUid],
      limit: 1,
    );
    if (existing.isNotEmpty &&
        (existing.first['portrait_path'] as String?)?.isNotEmpty == true) {
      return existing.first['portrait_path'] as String;
    }

    final roleFolder = _normalizeRoleFolder(role);
    var pool =
        await _pngPoolForGenreRole(bundle, genre.toLowerCase(), roleFolder);
    if (pool.isEmpty) {
      pool = await _pngPoolForGenreRole(bundle, genre.toLowerCase(), 'npcs');
    }

    final used = await db.query(
      'characters',
      columns: ['portrait_path'],
      where: 'novel_id = ? AND portrait_path IS NOT NULL',
      whereArgs: [novelId],
    );
    final usedSet = used
        .map((e) => e['portrait_path'] as String?)
        .whereType<String>()
        .toSet();

    var candidates = pool.where((p) => !usedSet.contains(p)).toList();
    if (candidates.isEmpty) {
      candidates = pool;
    }
    if (candidates.isEmpty) {
      final fallback = placeholderForGender(gender);
      await _persistPortrait(
        db,
        novelId,
        characterUid,
        fallback,
        displayName: displayName,
      );
      return fallback;
    }

    final pick = candidates[_rand.nextInt(candidates.length)];
    await _persistPortrait(
      db,
      novelId,
      characterUid,
      pick,
      displayName: displayName,
    );
    return pick;
  }

  Future<void> _persistPortrait(
    Database db,
    String novelId,
    String characterUid,
    String path, {
    String? displayName,
  }) async {
    final rows = await db.query(
      'characters',
      where: 'novel_id = ? AND uid = ?',
      whereArgs: [novelId, characterUid],
    );
    final label = displayName ?? characterUid;
    if (rows.isEmpty) {
      await db.insert('characters', {
        'id': _uuid.v4(),
        'novel_id': novelId,
        'uid': characterUid,
        'display_name': label,
        'role_tag': null,
        'gender': null,
        'portrait_path': path,
        'bubble_color': hashColorForUid(characterUid),
        'metadata_json': '{}',
        'first_seen_scene_id': null,
      });
    } else {
      await db.update(
        'characters',
        {
          'portrait_path': path,
          if (displayName != null) 'display_name': displayName,
        },
        where: 'novel_id = ? AND uid = ?',
        whereArgs: [novelId, characterUid],
      );
    }
  }

  String _normalizeRoleFolder(String role) {
    final r = role.trim().toLowerCase().replaceAll(' ', '_');
    if (r.isEmpty) return 'npcs';
    return r;
  }
}
