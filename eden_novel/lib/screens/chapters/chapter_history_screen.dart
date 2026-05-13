import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../providers.dart';

class ChapterHistoryScreen extends ConsumerStatefulWidget {
  const ChapterHistoryScreen({super.key, required this.novelId});

  final String novelId;

  @override
  ConsumerState<ChapterHistoryScreen> createState() =>
      _ChapterHistoryScreenState();
}

class _ChapterHistoryScreenState extends ConsumerState<ChapterHistoryScreen> {
  int _tick = 0;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Chapters')),
      body: FutureBuilder<Map<String, Object?>?>(
        key: ValueKey(_tick),
        future: ref.read(novelServiceProvider).getNovel(widget.novelId),
        builder: (context, novelSnap) {
          if (!novelSnap.hasData || novelSnap.data == null) {
            return const Center(child: Text('Novel not found'));
          }
          final tid = novelSnap.data!['active_timeline_id'] as String;
          return FutureBuilder<List<Map<String, Object?>>>(
            future: ref
                .read(chapterServiceProvider)
                .listChapters(widget.novelId, tid),
            builder: (context, snap) {
              if (!snap.hasData) {
                return const Center(child: CircularProgressIndicator());
              }
              final rows = snap.data!;
              if (rows.isEmpty) {
                return const Center(child: Text('No chapters yet.'));
              }
              return ListView.builder(
                itemCount: rows.length,
                itemBuilder: (c, i) {
                  final ch = rows[i];
                  return ListTile(
                    title: Text(ch['title']! as String),
                    subtitle: Text(ch['summary']! as String),
                    trailing: Text('#${ch['number']}'),
                    onTap: () => _replayDialog(context, ch),
                  );
                },
              );
            },
          );
        },
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () async {
          final novel =
              await ref.read(novelServiceProvider).getNovel(widget.novelId);
          if (novel == null) return;
          final tid = novel['active_timeline_id'] as String;
          await ref.read(chapterServiceProvider).generateFromSummaries(
                novelId: widget.novelId,
                timelineId: tid,
                summaries: await ref
                    .read(memoryServiceProvider)
                    .lastSceneSummaries(
                      novelId: widget.novelId,
                      timelineId: tid,
                      limit: 10,
                    ),
              );
          if (mounted) {
            setState(() => _tick++);
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(content: Text('Chapter generated.')),
            );
          }
        },
        label: const Text('Generate chapter'),
        icon: const Icon(Icons.auto_stories),
      ),
    );
  }

  void _replayDialog(BuildContext context, Map<String, Object?> chapter) {
    showDialog<void>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('Replay chapter'),
        content: const Text(
          'Yes creates a new active timeline branch with a copy of the current '
          'world state (future scenes use the branch).\n\n'
          'No closes this dialog (read-only replay of past text is not implemented yet).',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(c),
            child: const Text('No'),
          ),
          FilledButton(
            onPressed: () async {
              Navigator.pop(c);
              final title = chapter['title'] as String? ?? 'Branch';
              final newId = await ref
                  .read(novelServiceProvider)
                  .forkActiveTimeline(
                    novelId: widget.novelId,
                    branchName: 'Replay: $title',
                  );
              if (!context.mounted) return;
              if (newId != null) {
                setState(() => _tick++);
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text('Switched to new timeline $newId')),
                );
              } else {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Could not fork timeline.')),
                );
              }
            },
            child: const Text('Yes'),
          ),
        ],
      ),
    );
  }
}
