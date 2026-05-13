import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../providers.dart';

class TimelineBranchScreen extends ConsumerWidget {
  const TimelineBranchScreen({super.key, required this.novelId});

  final String novelId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(title: const Text('Timelines')),
      body: FutureBuilder<List<Map<String, Object?>>>(
        future: ref.read(databaseHelperProvider).database.then(
              (db) => db.query(
                'timelines',
                where: 'novel_id = ?',
                whereArgs: [novelId],
              ),
            ),
        builder: (context, snap) {
          if (!snap.hasData) {
            return const Center(child: CircularProgressIndicator());
          }
          final rows = snap.data!;
          return ListView(
            children: [
              const Padding(
                padding: EdgeInsets.all(16),
                child: Text('Branch tree (read-only preview). Forking clones world state.'),
              ),
              for (final t in rows)
                Card(
                  margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  child: ListTile(
                    title: Text(t['name']! as String),
                    subtitle: Text('id: ${t['id']}'),
                    trailing: const Icon(Icons.call_split),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}
