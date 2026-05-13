import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../providers.dart';

class SkillTreeScreen extends ConsumerWidget {
  const SkillTreeScreen({super.key, required this.novelId});

  final String novelId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Skill tree'),
            Text('Novel $novelId', style: const TextStyle(fontSize: 12)),
          ],
        ),
      ),
      body: FutureBuilder<List<Map<String, Object?>>>(
        future: ref.read(databaseHelperProvider).database.then(
              (db) => db.query(
                'skill_tree_nodes',
                where: 'novel_id = ?',
                whereArgs: [novelId],
                orderBy: 'path_name ASC, required_level ASC',
              ),
            ),
        builder: (context, snap) {
          if (!snap.hasData) {
            return const Center(child: CircularProgressIndicator());
          }
          final rows = snap.data!;
          if (rows.isEmpty) {
            return const Center(
              child: Padding(
                padding: EdgeInsets.all(24),
                child: Text(
                  'No skill tree data yet. Create a new novel to seed default paths, '
                  'or extend orchestration to insert [skill_tree_nodes] rows.',
                  textAlign: TextAlign.center,
                ),
              ),
            );
          }
          return InteractiveViewer(
            constrained: false,
            boundaryMargin: const EdgeInsets.all(200),
            minScale: 0.35,
            maxScale: 3,
            child: SizedBox(
              width: 760,
              height: 540,
              child: CustomPaint(
                painter: _BranchLinesPainter(),
                child: Padding(
                  padding: const EdgeInsets.all(28),
                  child: Wrap(
                    spacing: 18,
                    runSpacing: 56,
                    children: [
                      for (final r in rows)
                        _SkillTreeNodeTile(row: r),
                    ],
                  ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

class _SkillTreeNodeTile extends StatelessWidget {
  const _SkillTreeNodeTile({required this.row});

  final Map<String, Object?> row;

  @override
  Widget build(BuildContext context) {
    final hidden = (row['is_hidden'] as int? ?? 0) == 1;
    final locked = (row['is_unlocked'] as int? ?? 0) == 0;
    final label = (row['skill_name'] as String?) ?? 'Skill';
    final path = (row['path_name'] as String?) ?? '';
    final req = (row['required_level'] as num?)?.toInt() ?? 0;

    return GestureDetector(
      onTap: () => showDialog<void>(
        context: context,
        builder: (c) => AlertDialog(
          title: Text(hidden ? 'Hidden node' : label),
          content: Text(
            hidden
                ? 'Reach higher ranks to reveal this path.'
                : 'Path: $path\nRequired level: $req\n'
                    '${locked ? 'Locked — unlock via story progression.' : 'Unlocked.'}',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(c),
              child: const Text('Close'),
            ),
          ],
        ),
      ),
      child: Container(
        width: 128,
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(
          color: locked ? Colors.grey.shade800 : Colors.deepPurple.shade900,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: Colors.deepPurpleAccent),
        ),
        child: Text(
          hidden ? '???' : label,
          textAlign: TextAlign.center,
          maxLines: 3,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(
            color: locked ? Colors.white38 : Colors.white,
            fontSize: 12,
          ),
        ),
      ),
    );
  }
}

class _BranchLinesPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()
      ..color = Colors.white24
      ..strokeWidth = 2;
    canvas.drawLine(const Offset(40, 80), const Offset(200, 80), p);
    canvas.drawLine(const Offset(200, 80), const Offset(360, 80), p);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
