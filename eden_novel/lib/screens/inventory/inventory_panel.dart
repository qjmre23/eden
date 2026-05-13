import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/utils.dart';
import '../../providers.dart';

class InventoryPanel extends ConsumerWidget {
  const InventoryPanel({super.key, required this.novelId});

  final String novelId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(title: const Text('Inventory')),
      body: FutureBuilder<Map<String, Object?>?>(
        future: ref.read(databaseHelperProvider).database.then(
              (db) => db.query(
                'inventory',
                where: 'novel_id = ?',
                whereArgs: [novelId],
                limit: 1,
              ).then((r) => r.isEmpty ? null : r.first),
            ),
        builder: (context, snap) {
          if (!snap.hasData) {
            return const Center(child: CircularProgressIndicator());
          }
          final row = snap.data;
          final jsonStr = row?['json'] as String? ?? '{}';
          final map = safeJsonDecode(jsonStr);
          return SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: SelectableText(
              const JsonEncoder.withIndent('  ').convert(map),
            ),
          );
        },
      ),
    );
  }
}
