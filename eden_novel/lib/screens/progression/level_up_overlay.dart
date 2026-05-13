import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../providers.dart';
import '../../services/progression_service.dart';

class LevelUpOverlay extends ConsumerStatefulWidget {
  const LevelUpOverlay({super.key, required this.payload});

  final Map<String, dynamic> payload;

  @override
  ConsumerState<LevelUpOverlay> createState() => _LevelUpOverlayState();
}

class _LevelUpOverlayState extends ConsumerState<LevelUpOverlay> {
  final Map<String, int> _delta = {};
  List<String> _labels = const [];
  int _points = 0;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  Future<void> _load() async {
    final novelId = widget.payload['novelId'] as String?;
    if (novelId == null) {
      setState(() => _loading = false);
      return;
    }
    final novel = await ref.read(novelServiceProvider).getNovel(novelId);
    final genre = novel?['genre'] as String? ?? 'zombie';
    final labels = ProgressionService.genreStatLabels[genre] ??
        ProgressionService.genreStatLabels['zombie']!;
    final prog =
        await ref.read(progressionServiceProvider).loadOrInit(novelId, genre);
    setState(() {
      _labels = List.of(labels);
      for (final l in _labels) {
        _delta[l] = 0;
      }
      _points = ((prog['unspent_points'] as num?)?.toInt()) ?? 5;
      _loading = false;
    });
  }

  Widget _row(String label, int delayMs) {
    return Row(
      children: [
        Expanded(
          child: Text(
            label,
            style: const TextStyle(color: Colors.greenAccent),
          ),
        ),
        IconButton(
          onPressed: _points <= 0
              ? null
              : () => setState(() {
                    _delta[label] = (_delta[label] ?? 0) + 1;
                    _points -= 1;
                  }),
          icon: const Icon(Icons.add, color: Colors.white),
        ),
        IconButton(
          onPressed: (_delta[label] ?? 0) <= 0
              ? null
              : () => setState(() {
                    _delta[label] = (_delta[label] ?? 0) - 1;
                    _points += 1;
                  }),
          icon: const Icon(Icons.remove, color: Colors.white),
        ),
        Text(
          '${_delta[label] ?? 0}',
          style: const TextStyle(color: Colors.white),
        ),
      ],
    ).animate().fadeIn(delay: Duration(milliseconds: delayMs));
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Scaffold(
        backgroundColor: Colors.black,
        body: Center(child: CircularProgressIndicator()),
      );
    }
    final novelId = widget.payload['novelId'] as String?;
    final rows = <Widget>[];
    for (var i = 0; i < _labels.length; i++) {
      rows.add(_row(_labels[i], 100 + i * 120));
    }
    return Scaffold(
      backgroundColor: Colors.black,
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'LEVEL UP',
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.displaySmall?.copyWith(
                      color: const Color(0xFFFFD700),
                      fontWeight: FontWeight.w900,
                    ),
              )
                  .animate()
                  .fadeIn(duration: 300.ms)
                  .move(begin: const Offset(0, -36), curve: Curves.easeOutBack),
              const SizedBox(height: 8),
              Text(
                'Points remaining: $_points',
                textAlign: TextAlign.center,
                style: const TextStyle(color: Colors.white70),
              ),
              const SizedBox(height: 12),
              Expanded(child: ListView(children: rows)),
              FilledButton(
                onPressed: novelId == null
                    ? null
                    : () async {
                        final novel =
                            await ref.read(novelServiceProvider).getNovel(novelId);
                        final genre = novel?['genre'] as String? ?? 'zombie';
                        final prog = await ref
                            .read(progressionServiceProvider)
                            .loadOrInit(novelId, genre);
                        final stats = Map<String, dynamic>.from(
                          (prog['stats'] as Map?)?.cast<String, dynamic>() ??
                              {},
                        );
                        for (final e in _delta.entries) {
                          final cur = (stats[e.key] as num?)?.toInt() ?? 0;
                          stats[e.key] = cur + e.value;
                        }
                        prog['stats'] = stats;
                        prog['unspent_points'] = _points;
                        await ref
                            .read(progressionServiceProvider)
                            .save(novelId, prog);
                        if (context.mounted) context.pop();
                      },
                child: const Text('Confirm'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
