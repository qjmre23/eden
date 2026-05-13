import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../providers.dart';

class NovelSelectionScreen extends ConsumerWidget {
  const NovelSelectionScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Your novels'),
        actions: [
          IconButton(
            icon: const Icon(Icons.settings),
            onPressed: () => context.push('/settings'),
          ),
        ],
      ),
      body: FutureBuilder<List<Map<String, Object?>>>(
        future: ref.read(novelServiceProvider).listNovels(),
        builder: (context, snap) {
          if (!snap.hasData) {
            return const Center(child: CircularProgressIndicator());
          }
          final rows = snap.data!;
          if (rows.isEmpty) {
            return const Center(child: Text('No novels yet. Create one.'));
          }
          return ListView.builder(
            itemCount: rows.length,
            itemBuilder: (c, i) {
              final n = rows[i];
              return ListTile(
                title: Text(n['title']! as String),
                subtitle: Text(n['genre']! as String),
                onTap: () => context.push('/story/${n['id']}'),
              );
            },
          );
        },
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => context.push('/genre-picker'),
        label: const Text('New novel'),
        icon: const Icon(Icons.add),
      ),
    );
  }
}
