import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../providers.dart';

class WorldPanel extends ConsumerWidget {
  const WorldPanel({super.key, required this.novelId});

  final String novelId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(title: const Text('World')),
      body: FutureBuilder<Map<String, Object?>?>(
        future: ref.read(novelServiceProvider).getNovel(novelId),
        builder: (context, novelSnap) {
          if (!novelSnap.hasData || novelSnap.data == null) {
            return const Center(child: Text('Novel not found'));
          }
          final tid = novelSnap.data!['active_timeline_id'] as String?;
          if (tid == null || tid.isEmpty) {
            return const Center(child: Text('No active timeline on this novel.'));
          }
          return FutureBuilder<Map<String, dynamic>>(
            future: ref.read(worldStateServiceProvider).load(novelId, tid),
            builder: (context, snap) {
              if (!snap.hasData) {
                return const Center(child: CircularProgressIndicator());
              }
              return SingleChildScrollView(
                padding: const EdgeInsets.all(16),
                child: SelectableText(
                  const JsonEncoder.withIndent('  ').convert(snap.data!),
                ),
              );
            },
          );
        },
      ),
    );
  }
}
