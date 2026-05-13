import 'package:path/path.dart' as p;
import 'package:sqflite/sqflite.dart';

import 'migrations.dart';

class DatabaseHelper {
  DatabaseHelper._();
  static final DatabaseHelper instance = DatabaseHelper._();

  Database? _db;

  Future<Database> get database async {
    if (_db != null) return _db!;
    _db = await _open();
    return _db!;
  }

  Future<Database> _open() async {
    final dir = await getDatabasesPath();
    final path = p.join(dir, 'eden_novel.db');
    return openDatabase(
      path,
      version: EdenMigrations.version,
      onConfigure: (db) async {
        await db.execute('PRAGMA foreign_keys = ON');
      },
      onCreate: EdenMigrations.onCreate,
      onUpgrade: EdenMigrations.onUpgrade,
    );
  }

  Future<void> close() async {
    await _db?.close();
    _db = null;
  }
}
