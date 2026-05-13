import 'dart:convert';

import 'package:sqflite/sqflite.dart';

import '../core/utils.dart';
import '../database/database_helper.dart';
import 'model_service.dart';
import 'progression_fallback_skills.dart';
import '../parsers/metadata_parser.dart';

/// Universal leveling / stats per genre.
class ProgressionService {
  ProgressionService(this._db, this._model);

  final DatabaseHelper _db;
  final ModelService _model;

  static const Map<String, List<String>> genreStatLabels = {
    'zombie': [
      'Core Level',
      'Mutation Stability',
      'Infection Evolution',
      'Survival Rank',
      'Biomass Adaptation',
      'Combat Instinct',
      'Scavenging',
    ],
    'school': [
      'Reputation',
      'Intelligence',
      'Athletic Ability',
      'Social Influence',
      'Club Rank',
      'Academic Score',
      'Leadership',
    ],
    'fantasy': [
      'Mana Capacity',
      'Swordsmanship',
      'Blessing Rank',
      'Guild Reputation',
      'Elemental Affinity',
      'Magic Control',
      'Endurance',
    ],
    'cyberpunk': [
      'Neural Sync',
      'Implant Stability',
      'Hacking Skill',
      'Threat Rating',
      'Corporate Influence',
      'Reflex Speed',
      'Black Market Rep',
    ],
    'romance': [
      'Trust',
      'Emotional Bond',
      'Relationship Stage',
      'Intimacy Progression',
      'Emotional Stability',
      'Charisma',
      'Empathy',
    ],
    'cultivation': [
      'Realm Level',
      'Spiritual Root Purity',
      'Dao Comprehension',
      'Sect Rank',
      'Artifact Proficiency',
      'Qi Density',
      'Mental Fortitude',
    ],
    'military_war': [
      'Combat Rank',
      'Tactical Skill',
      'Unit Loyalty',
      'Battlefield Experience',
      'Command Authority',
      'Endurance',
      'Morale',
    ],
    'mafia': [
      'Influence',
      'Street Cred',
      'Loyalty Rating',
      'Territory Control',
      'Fear Rating',
      'Negotiation',
      'Combat Skill',
    ],
    'horror': [
      'Sanity',
      'Fear Resistance',
      'Survival Instinct',
      'Occult Knowledge',
      'Stealth',
      'Endurance',
      'Perception',
    ],
    'detective': [
      'Deduction',
      'Evidence Gathering',
      'Network Contacts',
      'Intimidation',
      'Observation',
      'Case Reputation',
      'Legal Knowledge',
    ],
    'space_scifi': [
      'Neural Interface',
      'Piloting',
      'Engineering Skill',
      'Combat Training',
      'Alien Language',
      'Rank',
      'Exploration Points',
    ],
    'apocalypse': [
      'Survival Rank',
      'Group Loyalty',
      'Resource Management',
      'Combat Level',
      'Fortification Skill',
      'Leadership',
      'Endurance',
    ],
    'historical': [
      'Nobility Rank',
      'Political Influence',
      'Combat Mastery',
      'Court Reputation',
      'Wealth',
      'Loyalty',
      'Strategic Mind',
    ],
    'survival': [
      'Endurance',
      'Foraging',
      'Crafting',
      'Navigation',
      'Fire Mastery',
      'Hunting',
      'Shelter Building',
    ],
    'superpower': [
      'Power Level',
      'Control Mastery',
      'Threat Class',
      'Hero Rank',
      'Public Reputation',
      'Combat Score',
      'Stamina',
    ],
    'isekai': [
      'Adventurer Rank',
      'Magic Proficiency',
      'World Adaptation',
      'Party Reputation',
      'Blessing Level',
      'Combat Level',
      'Charisma',
    ],
    'vampire': [
      'Blood Rank',
      'Bloodline Purity',
      'Dominion',
      'Age Power',
      'Sunlight Resistance',
      'Influence',
      'Feeding Control',
    ],
    'slice_of_life': [
      'Social Bonds',
      'Life Experience',
      'Happiness',
      'Skill Mastery',
      'Reputation',
      'Relationships',
      'Personal Growth',
    ],
    'thriller': [
      'Threat Assessment',
      'Survival Instinct',
      'Network Trust',
      'Deception',
      'Combat Readiness',
      'Intelligence',
      'Endurance',
    ],
    'crime_noir': [
      'Street Reputation',
      'Case Closed Count',
      'Police Heat',
      'Underworld Trust',
      'Combat Skill',
      'Deduction',
      'Contacts',
    ],
  };

  Future<Map<String, dynamic>> loadOrInit(String novelId, String genre) async {
    final db = await _db.database;
    final rows = await db.query(
      'progression_data',
      where: 'novel_id = ?',
      whereArgs: [novelId],
      limit: 1,
    );
    if (rows.isEmpty) {
      final labels = genreStatLabels[genre] ?? genreStatLabels['zombie']!;
      final stats = {for (final l in labels) l: 1};
      final initial = {
        'genre': genre,
        'stats': stats,
        'unspent_points': 0,
        'rank': 'Bronze Rank I',
      };
      await db.insert('progression_data', {
        'novel_id': novelId,
        'json': jsonEncode(initial),
        'updated_at': DateTime.now().millisecondsSinceEpoch,
      });
      return initial;
    }
    return safeJsonDecode(rows.first['json']! as String);
  }

  Future<void> save(String novelId, Map<String, dynamic> data) async {
    final db = await _db.database;
    await db.insert(
      'progression_data',
      {
        'novel_id': novelId,
        'json': jsonEncode(data),
        'updated_at': DateTime.now().millisecondsSinceEpoch,
      },
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  Future<Map<String, dynamic>> generateSkillViaModel(String genre) async {
    final prompt = '''
Generate ONE unique skill for a $genre story character. Output ONLY JSON:
{ "name": "...", "description": "...", "effects": ["..."], "rarity": "common|rare|epic|legendary", "evolution_hint": "..." }
''';
    try {
      final out = await _model.complete(prompt, maxTokens: 256);
      final map = MetadataParser.tryParseJsonObject(out);
      if (map['name'] is String && map['description'] is String) {
        return map;
      }
    } catch (_) {}
    final names = kFallbackSkillNames[genre] ?? kFallbackSkillNames['zombie']!;
    return {
      'name': names.first,
      'description': 'Fallback skill for $genre.',
      'effects': const ['Passive resilience'],
      'rarity': 'common',
      'evolution_hint': 'Evolve through story milestones.',
    };
  }
}
