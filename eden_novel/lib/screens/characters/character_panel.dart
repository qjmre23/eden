import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../database/models/db_models.dart';
import '../../providers.dart';
import '../../widgets/eden_portrait.dart';

class CharacterPanel extends ConsumerWidget {
  const CharacterPanel({super.key, required this.novelId});

  final String novelId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(title: const Text('Characters')),
      body: FutureBuilder<List<Map<String, Object?>>>(
        future: ref.read(databaseHelperProvider).database.then(
              (db) => db.query(
                'characters',
                where: 'novel_id = ?',
                whereArgs: [novelId],
              ),
            ),
        builder: (context, snap) {
          if (!snap.hasData) {
            return const Center(child: CircularProgressIndicator());
          }
          final rows = snap.data!;
          if (rows.isEmpty) {
            return const Center(child: Text('No characters recorded yet.'));
          }
          return ListView.builder(
            itemCount: rows.length,
            itemBuilder: (c, i) {
              final ch = CharacterRow.fromMap(rows[i]);
              return ExpansionTile(
                leading: EdenPortrait(path: ch.portraitPath, size: 40),
                title: Text(ch.displayName),
                subtitle: Text('${ch.uid} · ${ch.roleTag ?? ''}'),
                children: [
                  ListTile(
                    title: const Text('Metadata'),
                    subtitle: Text(
                      ch.metadataMap().entries.map((e) => '${e.key}: ${e.value}').join('\n'),
                    ),
                  ),
                ],
              );
            },
          );
        },
      ),
    );
  }
}
