import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../core/extensions.dart';
import '../../core/model_path_util.dart';
import '../../core/utils.dart';
import '../../parsers/tag_parser.dart';
import '../../providers.dart';
import '../../widgets/messenger_bubble.dart';
import '../../widgets/pilot_toggle.dart';
import '../../widgets/typing_indicator.dart';

class StoryScreen extends ConsumerStatefulWidget {
  const StoryScreen({super.key, required this.novelId});

  final String novelId;

  @override
  ConsumerState<StoryScreen> createState() => _StoryScreenState();
}

class _StoryScreenState extends ConsumerState<StoryScreen> {
  final _scroll = ScrollController();
  final _custom = TextEditingController();
  ParsedScene? _scene;
  bool _loading = false;
  bool _typing = false;
  int _visibleSegmentCount = 0;
  Timer? _staggerTimer;
  String? _genre;
  String? _timelineId;
  Map<String, String?> _portraitByUid = {};
  Map<String, int> _bubbleColorByUid = {};

  @override
  void initState() {
    super.initState();
    _bootstrap();
  }

  Future<void> _bootstrap() async {
    final novel = await ref.read(novelServiceProvider).getNovel(widget.novelId);
    if (novel == null) return;
    setState(() {
      _genre = novel['genre'] as String?;
      _timelineId = novel['active_timeline_id'] as String?;
    });
    final path = await resolveStoredModelPath();
    if (path != null) {
      try {
        await ref.read(modelServiceProvider).loadModel(path);
      } catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Could not load model: $e')),
          );
        }
      }
    }
    await _reloadCharacterVisuals();
  }

  Future<void> _reloadCharacterVisuals() async {
    final db = await ref.read(databaseHelperProvider).database;
    final rows = await db.query(
      'characters',
      columns: ['uid', 'portrait_path', 'bubble_color'],
      where: 'novel_id = ?',
      whereArgs: [widget.novelId],
    );
    final portraits = <String, String?>{};
    final colors = <String, int>{};
    for (final r in rows) {
      final uid = r['uid']! as String;
      portraits[uid] = r['portrait_path'] as String?;
      final bc = r['bubble_color'];
      colors[uid] = bc is int ? bc : (bc as num?)?.toInt() ?? hashColorForUid(uid);
    }
    if (mounted) {
      setState(() {
        _portraitByUid = portraits;
        _bubbleColorByUid = colors;
      });
    }
  }

  @override
  void dispose() {
    _staggerTimer?.cancel();
    _scroll.dispose();
    _custom.dispose();
    super.dispose();
  }

  int _gapBeforeSegment(SceneSegment seg) {
    final p = seg.pauseMs;
    if (p != null && p > 0) {
      return p.clamp(120, 8000);
    }
    if (seg.isNarrator) return 240;
    return 360;
  }

  void _scrollToEndSoon() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scroll.hasClients) {
        _scroll.animateTo(
          _scroll.position.maxScrollExtent,
          duration: const Duration(milliseconds: 420),
          curve: Curves.easeOut,
        );
      }
    });
  }

  /// Cinematic stagger: first line appears immediately; later lines respect pauseMs / defaults.
  void _runStaggeredReveal(List<SceneSegment> segs) {
    _staggerTimer?.cancel();
    if (segs.length <= 1) {
      _scrollToEndSoon();
      return;
    }
    var visible = _visibleSegmentCount;
    void tick() {
      if (!mounted || visible >= segs.length) {
        _scrollToEndSoon();
        return;
      }
      final gap = _gapBeforeSegment(segs[visible]);
      _staggerTimer = Timer(Duration(milliseconds: gap), () {
        if (!mounted) return;
        visible++;
        setState(() => _visibleSegmentCount = visible);
        _scrollToEndSoon();
        tick();
      });
    }

    tick();
  }

  Future<void> _advance(String action) async {
    if (_genre == null || _timelineId == null) return;
    if (!ref.read(modelServiceProvider).isLoaded) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Load a GGUF model from setup or Story bootstrap first.'),
        ),
      );
      return;
    }
    _staggerTimer?.cancel();
    setState(() {
      _loading = true;
      _typing = true;
    });
    try {
      final pilot = await SharedPreferences.getInstance()
          .then((p) => p.getBool('pilot_mode_active') ?? false);
      if (pilot &&
          _scene != null &&
          _scene!.interactionMode == InteractionMode.decision &&
          _scene!.choices.isNotEmpty) {
        final choices = [..._scene!.choices, 'Custom action'];
        final ws = await ref
            .read(worldStateServiceProvider)
            .load(widget.novelId, _timelineId!);
        final idx = await ref.read(pilotServiceProvider).pickChoiceIndex(
              novelId: widget.novelId,
              timelineId: _timelineId!,
              genre: _genre!,
              choices: choices,
              mcEmotionalState:
                  ws['emotional_state']?.toString() ?? 'neutral',
              arcGoal: ws['current_arc']?.toString() ?? 'Survive',
            );
        final safe = math.min(math.max(idx, 0), choices.length - 1);
        action = choices[safe];
      }
      final orch = ref.read(orchestrationServiceProvider);
      final parsed = await orch.runScene(
        novelId: widget.novelId,
        timelineId: _timelineId!,
        genre: _genre!,
        userAction: action,
      );
      if (!mounted) return;
      final segs = parsed.segments;
      setState(() {
        _scene = parsed;
        _loading = false;
        _typing = false;
        _visibleSegmentCount = segs.isEmpty ? 0 : 1;
      });
      _runStaggeredReveal(segs);
      await _reloadCharacterVisuals();
      if (parsed.pilotPause != null && parsed.pilotPause!.isNotEmpty) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text('Pilot pause: ${parsed.pilotPause}'),
              duration: const Duration(seconds: 4),
            ),
          );
        }
      }
      if (parsed.levelUp == true) {
        if (!mounted) return;
        context.push('/level-up', extra: {'novelId': widget.novelId});
      }
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _typing = false;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Scene error: $e')),
      );
    }
  }

  void _nav(String route) {
    Navigator.of(context).pop();
    context.push(route);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Story'),
        actions: const [
          Padding(
            padding: EdgeInsets.only(right: 8),
            child: PilotToggle(),
          ),
        ],
      ),
      drawer: Drawer(
        child: ListView(
          children: [
            ListTile(
              title: const Text('Characters'),
              onTap: () => _nav('/characters/${widget.novelId}'),
            ),
            ListTile(
              title: const Text('Status'),
              onTap: () => _nav('/status/${widget.novelId}'),
            ),
            ListTile(
              title: const Text('World'),
              onTap: () => _nav('/world/${widget.novelId}'),
            ),
            ListTile(
              title: const Text('Inventory'),
              onTap: () => _nav('/inventory/${widget.novelId}'),
            ),
            ListTile(
              title: const Text('Chapters'),
              onTap: () => _nav('/chapters/${widget.novelId}'),
            ),
            ListTile(
              title: const Text('Skill tree'),
              onTap: () => _nav('/skill-tree/${widget.novelId}'),
            ),
            ListTile(
              title: const Text('Timeline'),
              onTap: () => _nav('/timeline/${widget.novelId}'),
            ),
            ListTile(
              title: const Text('Ask Eden'),
              onTap: () {
                Navigator.of(context).pop();
                _askEden(context);
              },
            ),
          ],
        ),
      ),
      body: Column(
        children: [
          Expanded(
            child: ListView(
              controller: _scroll,
              padding: const EdgeInsets.only(bottom: 16),
              children: [
                if (_scene == null)
                  const Padding(
                    padding: EdgeInsets.all(24),
                    child: Text('Tap “Begin” to generate the opening scene.'),
                  )
                else ...[
                  for (final seg in _scene!.segments.take(
                    math.min(
                      _visibleSegmentCount,
                      _scene!.segments.length,
                    ),
                  ))
                    if (seg.isNarrator)
                      Container(
                        width: double.infinity,
                        margin: const EdgeInsets.symmetric(
                            vertical: 6, horizontal: 8),
                        padding: const EdgeInsets.all(12),
                        color: Colors.grey.shade800,
                        child: Text(
                          seg.text,
                          style: const TextStyle(fontStyle: FontStyle.italic),
                        ),
                      )
                    else
                      MessengerBubble(
                        name: seg.speakerLabel ?? seg.speakerUid ?? 'Speaker',
                        text: seg.text,
                        color: (seg.speakerUid != null &&
                                _bubbleColorByUid.containsKey(seg.speakerUid))
                            ? _bubbleColorByUid[seg.speakerUid]!.toColor()
                            : hashColorForUid(seg.speakerUid ?? 'n').toColor(),
                        avatarPath: seg.speakerUid != null
                            ? _portraitByUid[seg.speakerUid]
                            : null,
                        emotion: seg.emotion,
                      ),
                  if (_loading && _typing)
                    const Center(child: TypingIndicator())
                  else if (_scene!.segments.isNotEmpty &&
                      _visibleSegmentCount < _scene!.segments.length &&
                      !_loading)
                    const Center(child: TypingIndicator()),
                ],
              ],
            ),
          ),
          if (_scene != null &&
              _scene!.interactionMode == InteractionMode.decision)
            _choiceBar(),
          if (_scene != null &&
              _scene!.interactionMode == InteractionMode.roleplay)
            _roleplayBar(),
          if (_scene == null ||
              _scene!.interactionMode == InteractionMode.cinematic ||
              _scene!.interactionMode == InteractionMode.passive)
            Padding(
              padding: const EdgeInsets.all(8),
              child: FilledButton(
                onPressed: _loading
                    ? null
                    : () => _advance(
                          _scene == null ? 'Begin story' : 'Tap to continue',
                        ),
                child: Text(_scene == null ? 'Begin' : 'Tap to continue'),
              ),
            ),
        ],
      ),
    );
  }

  Widget _choiceBar() {
    final choices = _scene?.choices ?? const [];
    return Padding(
      padding: const EdgeInsets.all(8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (final c in choices)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 4),
              child: OutlinedButton(
                onPressed: _loading ? null : () => _advance(c),
                child: Text(c),
              ),
            ),
          OutlinedButton(
            onPressed: _loading
                ? null
                : () => _advance(_custom.text.trim().isEmpty
                    ? 'Custom action'
                    : _custom.text.trim()),
            child: const Text('Custom Action'),
          ),
          TextField(
            controller: _custom,
            decoration: const InputDecoration(hintText: 'Custom action text'),
          ),
        ],
      ),
    );
  }

  Widget _roleplayBar() {
    return Padding(
      padding: const EdgeInsets.all(8),
      child: Row(
        children: [
          Expanded(
            child: TextField(
              controller: _custom,
              decoration: const InputDecoration(hintText: 'Type your action'),
            ),
          ),
          IconButton(
            onPressed: _loading
                ? null
                : () => _advance(
                      _custom.text.trim().isEmpty ? '…' : _custom.text.trim(),
                    ),
            icon: const Icon(Icons.send),
          ),
        ],
      ),
    );
  }

  Future<void> _askEden(BuildContext context) async {
    final ctrl = TextEditingController();
    String? ans;
    try {
      ans = await showDialog<String>(
        context: context,
        builder: (c) => AlertDialog(
          title: const Text('Ask Eden'),
          content: TextField(
            controller: ctrl,
            decoration: const InputDecoration(hintText: 'Lore question'),
          ),
          actions: [
            TextButton(
                onPressed: () => Navigator.pop(c), child: const Text('Close')),
            FilledButton(
              onPressed: () async {
                if (_timelineId == null) return;
                final svc = ref.read(askEdenServiceProvider);
                final out = await svc.answer(
                  novelId: widget.novelId,
                  timelineId: _timelineId!,
                  question: ctrl.text,
                );
                if (c.mounted) Navigator.pop(c, out);
              },
              child: const Text('Ask'),
            ),
          ],
        ),
      );
    } finally {
      ctrl.dispose();
    }
    if (ans != null && context.mounted) {
      showDialog<void>(
        context: context,
        builder: (c) => AlertDialog(
          title: const Text('Ask Eden'),
          content: SingleChildScrollView(child: Text(ans!)),
          actions: [
            TextButton(
                onPressed: () => Navigator.pop(c), child: const Text('OK')),
          ],
        ),
      );
    }
  }
}
