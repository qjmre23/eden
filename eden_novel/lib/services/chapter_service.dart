import 'package:sqflite/sqflite.dart';
import 'package:uuid/uuid.dart';

import '../database/database_helper.dart';
import '../parsers/metadata_parser.dart';
import 'model_service.dart';

class ChapterService {
  ChapterService(this._db, this._model);

  final DatabaseHelper _db;
  final ModelService _model;
  final _uuid = const Uuid();

  Future<void> generateFromSummaries({
    required String novelId,
    required String timelineId,
    required List<String> summaries,
  }) async {
    if (summaries.isEmpty) return;
    final prompt = '''
From these scene summaries, output ONLY JSON:
{ "title": "...", "summary": "..." }
Summaries:
${summaries.join('\n')}
''';
    String title = 'Chapter';
    String summary = summaries.join(' ');
    try {
      final out = await _model.complete(prompt, maxTokens: 256);
      final j = MetadataParser.tryParseJsonObject(out);
      if (j['title'] is String) title = j['title'] as String;
      if (j['summary'] is String) summary = j['summary'] as String;
    } catch (_) {}

    final db = await _db.database;
    final count = Sqflite.firstIntValue(await db.rawQuery(
          'SELECT COUNT(*) FROM chapters WHERE novel_id = ? AND timeline_id = ?',
          [novelId, timelineId],
        )) ??
        0;
    await db.insert('chapters', {
      'id': _uuid.v4(),
      'novel_id': novelId,
      'timeline_id': timelineId,
      'number': count + 1,
      'title': title,
      'summary': summary,
      'character_snapshot': '{}',
      'created_at': DateTime.now().millisecondsSinceEpoch,
    });
  }

  Future<List<Map<String, Object?>>> listChapters(
      String novelId, String timelineId) async {
    final db = await _db.database;
    return db.query(
      'chapters',
      where: 'novel_id = ? AND timeline_id = ?',
      whereArgs: [novelId, timelineId],
      orderBy: 'number ASC',
    );
  }
}
