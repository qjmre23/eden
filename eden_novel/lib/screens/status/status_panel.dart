import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../providers.dart';

class StatusPanel extends ConsumerWidget {
  const StatusPanel({super.key, required this.novelId});

  final String novelId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(title: const Text('Status')),
      body: FutureBuilder<Map<String, dynamic>>(
        future: ref.read(novelServiceProvider).getNovel(novelId).then((n) async {
          final g = n?['genre'] as String? ?? 'zombie';
          return ref.read(progressionServiceProvider).loadOrInit(novelId, g);
        }),
        builder: (context, snap) {
          if (!snap.hasData) {
            return const Center(child: CircularProgressIndicator());
          }
          final p = snap.data!;
          return SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: SelectableText(const JsonEncoder.withIndent('  ').convert(p)),
          );
        },
      ),
    );
  }
}
