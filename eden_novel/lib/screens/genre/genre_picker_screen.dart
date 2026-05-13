import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/genres.dart';
import '../../providers.dart';

class GenrePickerScreen extends ConsumerWidget {
  const GenrePickerScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(title: const Text('Choose genre')),
      body: GridView.builder(
        padding: const EdgeInsets.all(12),
        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: 2,
          childAspectRatio: 2.4,
          crossAxisSpacing: 8,
          mainAxisSpacing: 8,
        ),
        itemCount: kGenres.length,
        itemBuilder: (c, i) {
          final g = kGenres[i];
          return OutlinedButton(
            onPressed: () async {
              final title = await _askTitle(context);
              if (title == null || title.isEmpty) return;
              final seed = await _askSeed(context);
              final created = await ref.read(novelServiceProvider).createNovel(
                    title: title,
                    genre: g,
                    storySeed: seed,
                  );
              if (!context.mounted) return;
              context.go('/story/${created['id']}');
            },
            child: Text(g.replaceAll('_', ' ')),
          );
        },
      ),
    );
  }

  Future<String?> _askTitle(BuildContext context) async {
    final ctrl = TextEditingController();
    return showDialog<String>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('Novel title'),
        content: TextField(
          controller: ctrl,
          decoration: const InputDecoration(hintText: 'Title'),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c), child: const Text('Cancel')),
          FilledButton(
            onPressed: () => Navigator.pop(c, ctrl.text.trim()),
            child: const Text('Next'),
          ),
        ],
      ),
    );
  }

  Future<String?> _askSeed(BuildContext context) async {
    final ctrl = TextEditingController();
    return showDialog<String>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('Story seed (optional)'),
        content: TextField(
          controller: ctrl,
          maxLines: 3,
          decoration: const InputDecoration(hintText: 'Optional premise'),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c, null), child: const Text('Skip')),
          FilledButton(
            onPressed: () => Navigator.pop(c, ctrl.text.trim()),
            child: const Text('Create'),
          ),
        ],
      ),
    );
  }
}
