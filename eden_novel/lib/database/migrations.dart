import 'package:sqflite/sqflite.dart';

class EdenMigrations {
  static const version = 1;

  static Future<void> onCreate(Database db, int v) async {
    await db.execute('''
CREATE TABLE novels (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  genre TEXT NOT NULL,
  story_seed TEXT,
  created_at INTEGER NOT NULL,
  active_timeline_id TEXT
);
''');
    await db.execute('''
CREATE TABLE chapters (
  id TEXT PRIMARY KEY,
  novel_id TEXT NOT NULL,
  timeline_id TEXT NOT NULL,
  number INTEGER NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  character_snapshot TEXT,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (novel_id) REFERENCES novels (id) ON DELETE CASCADE
);
''');
    await db.execute('''
CREATE TABLE scenes (
  id TEXT PRIMARY KEY,
  novel_id TEXT NOT NULL,
  timeline_id TEXT NOT NULL,
  chapter_id TEXT,
  raw_output TEXT,
  parsed_json TEXT,
  scene_index INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (novel_id) REFERENCES novels (id) ON DELETE CASCADE
);
''');
    await db.execute('''
CREATE TABLE characters (
  id TEXT PRIMARY KEY,
  novel_id TEXT NOT NULL,
  uid TEXT NOT NULL,
  display_name TEXT NOT NULL,
  role_tag TEXT,
  gender TEXT,
  portrait_path TEXT,
  bubble_color INTEGER NOT NULL,
  metadata_json TEXT,
  first_seen_scene_id TEXT,
  UNIQUE(novel_id, uid),
  FOREIGN KEY (novel_id) REFERENCES novels (id) ON DELETE CASCADE
);
''');
    await db.execute('''
CREATE TABLE character_relationships (
  id TEXT PRIMARY KEY,
  novel_id TEXT NOT NULL,
  char_a TEXT NOT NULL,
  char_b TEXT NOT NULL,
  rel_type TEXT NOT NULL,
  value REAL NOT NULL,
  notes TEXT,
  FOREIGN KEY (novel_id) REFERENCES novels (id) ON DELETE CASCADE
);
''');
    await db.execute('''
CREATE TABLE world_state (
  novel_id TEXT NOT NULL,
  timeline_id TEXT NOT NULL,
  json TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (novel_id, timeline_id),
  FOREIGN KEY (novel_id) REFERENCES novels (id) ON DELETE CASCADE
);
''');
    await db.execute('''
CREATE TABLE progression_data (
  novel_id TEXT PRIMARY KEY,
  json TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (novel_id) REFERENCES novels (id) ON DELETE CASCADE
);
''');
    await db.execute('''
CREATE TABLE skill_registry (
  id TEXT PRIMARY KEY,
  novel_id TEXT NOT NULL,
  skill_name TEXT NOT NULL,
  description TEXT NOT NULL,
  effects_json TEXT,
  rarity TEXT NOT NULL,
  evolution_hint TEXT,
  source TEXT,
  FOREIGN KEY (novel_id) REFERENCES novels (id) ON DELETE CASCADE
);
''');
    await db.execute('''
CREATE TABLE skill_tree_nodes (
  id TEXT PRIMARY KEY,
  novel_id TEXT NOT NULL,
  parent_id TEXT,
  skill_name TEXT NOT NULL,
  is_unlocked INTEGER NOT NULL,
  is_hidden INTEGER NOT NULL,
  path_name TEXT NOT NULL,
  required_level INTEGER NOT NULL,
  required_skills_json TEXT,
  genre TEXT NOT NULL,
  FOREIGN KEY (novel_id) REFERENCES novels (id) ON DELETE CASCADE
);
''');
    await db.execute('''
CREATE TABLE timelines (
  id TEXT PRIMARY KEY,
  novel_id TEXT NOT NULL,
  parent_timeline_id TEXT,
  name TEXT NOT NULL,
  forked_at_chapter INTEGER,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (novel_id) REFERENCES novels (id) ON DELETE CASCADE
);
''');
    await db.execute('''
CREATE TABLE memories (
  id TEXT PRIMARY KEY,
  novel_id TEXT NOT NULL,
  timeline_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (novel_id) REFERENCES novels (id) ON DELETE CASCADE
);
''');
    await db.execute('''
CREATE TABLE inventory (
  novel_id TEXT PRIMARY KEY,
  json TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (novel_id) REFERENCES novels (id) ON DELETE CASCADE
);
''');
    await db.execute('''
CREATE TABLE presets_registry (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL UNIQUE,
  hash TEXT,
  loaded_at INTEGER NOT NULL
);
''');
  }

  static Future<void> onUpgrade(
      Database db, int oldVersion, int newVersion) async {}
}
