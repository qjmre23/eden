import 'package:flutter/foundation.dart';

enum InteractionMode { cinematic, passive, decision, roleplay }

class ParsedTagEvent {
  ParsedTagEvent({
    required this.kind,
    this.payload,
  });

  final String kind;
  final String? payload;
}

class ParsedScene {
  ParsedScene({
    required this.segments,
    required this.choices,
    required this.events,
    this.interactionMode = InteractionMode.passive,
    this.location,
    this.levelUp,
    this.pilotPause,
    this.chapterEnd,
  });

  final List<SceneSegment> segments;
  final List<String> choices;
  final List<ParsedTagEvent> events;
  InteractionMode interactionMode;
  String? location;
  bool? levelUp;
  String? pilotPause;
  bool? chapterEnd;
}

class SceneSegment {
  SceneSegment({
    this.speakerUid,
    this.speakerLabel,
    this.text = '',
    this.isNarrator = false,
    this.emotion,
    this.pauseMs,
    this.boldRanges = const [],
    this.italicRanges = const [],
    this.whisperRanges = const [],
    this.thoughtRanges = const [],
  });

  final String? speakerUid;
  final String? speakerLabel;
  final String text;
  final bool isNarrator;
  final String? emotion;
  final int? pauseMs;
  final List<(int start, int end)> boldRanges;
  final List<(int start, int end)> italicRanges;
  final List<(int start, int end)> whisperRanges;
  final List<(int start, int end)> thoughtRanges;
}

/// Handles Eden structured markup. Unknown tags: log and skip.
class TagParser {
  static final _tag = RegExp(r'/\*\*([^*]+)\*\*/', multiLine: true);

  static InteractionMode _modeFrom(String v) {
    switch (v.toLowerCase()) {
      case 'cinematic':
        return InteractionMode.cinematic;
      case 'decision':
        return InteractionMode.decision;
      case 'roleplay':
        return InteractionMode.roleplay;
      case 'passive':
      default:
        return InteractionMode.passive;
    }
  }

  static ParsedScene parse(String raw) {
    final segments = <SceneSegment>[];
    final choices = <String>[];
    final events = <ParsedTagEvent>[];
    var mode = InteractionMode.passive;
    String? location;
    bool? levelUp;
    String? pilotPause;
    bool? chapterEnd;

    String? currentUid;
    String? currentEmotion;
    var pendingPauseMs = 0;
    final buffer = StringBuffer();

    void flushText() {
      final t = buffer.toString().trim();
      buffer.clear();
      if (t.isEmpty) return;
      final pauseBefore = pendingPauseMs > 0 ? pendingPauseMs : null;
      pendingPauseMs = 0;
      if (t.startsWith('[Narrator]')) {
        segments.add(SceneSegment(
          isNarrator: true,
          text: t.replaceFirst(RegExp(r'^\[Narrator\]\s*'), ''),
          pauseMs: pauseBefore,
        ));
      } else {
        final m = RegExp(r'^\[([^\]]+)\]\s*').firstMatch(t);
        if (m != null) {
          segments.add(SceneSegment(
            speakerUid: currentUid,
            speakerLabel: m.group(1),
            text: t.substring(m.end),
            emotion: currentEmotion,
            pauseMs: pauseBefore,
          ));
        } else {
          segments.add(SceneSegment(
            speakerUid: currentUid,
            text: t,
            emotion: currentEmotion,
            pauseMs: pauseBefore,
          ));
        }
      }
      currentEmotion = null;
    }

    final matches = _tag.allMatches(raw);
    var cursor = 0;
    for (final m in matches) {
      final between = raw.substring(cursor, m.start);
      buffer.write(between);
      cursor = m.end;

      final inner = m.group(1)!.trim();
      if (inner == 'scene_start') {
        events.add(ParsedTagEvent(kind: 'scene_start'));
        continue;
      }
      if (inner == 'scene_end') {
        flushText();
        events.add(ParsedTagEvent(kind: 'scene_end'));
        continue;
      }
      if (inner.startsWith('location:')) {
        flushText();
        location = inner.substring('location:'.length).trim();
        events.add(ParsedTagEvent(kind: 'location', payload: location));
        continue;
      }
      if (inner.startsWith('location_change:')) {
        flushText();
        location = inner.substring('location_change:'.length).trim();
        events.add(ParsedTagEvent(kind: 'location_change', payload: location));
        continue;
      }
      if (inner.startsWith('interaction_mode:')) {
        flushText();
        final v = inner.substring('interaction_mode:'.length).trim();
        mode = _modeFrom(v);
        events.add(ParsedTagEvent(kind: 'interaction_mode', payload: v));
        continue;
      }
      if (inner.startsWith('speaker_uid:')) {
        flushText();
        currentUid = inner.substring('speaker_uid:'.length).trim();
        events.add(ParsedTagEvent(kind: 'speaker_uid', payload: currentUid));
        continue;
      }
      if (inner == 'choice') {
        flushText();
        events.add(ParsedTagEvent(kind: 'choice_marker'));
        continue;
      }
      if (inner == 'level_up:true') {
        flushText();
        levelUp = true;
        events.add(ParsedTagEvent(kind: 'level_up'));
        continue;
      }
      if (inner.startsWith('new_character:')) {
        final name = inner.substring('new_character:'.length).trim();
        events.add(ParsedTagEvent(kind: 'new_character', payload: name));
        continue;
      }
      if (inner.startsWith('character_update:')) {
        events.add(ParsedTagEvent(kind: 'character_update', payload: inner));
        continue;
      }
      if (inner == 'chapter_end:true') {
        flushText();
        chapterEnd = true;
        events.add(ParsedTagEvent(kind: 'chapter_end'));
        continue;
      }
      if (inner.startsWith('pilot_pause:')) {
        flushText();
        pilotPause = inner.substring('pilot_pause:'.length).trim();
        events.add(ParsedTagEvent(kind: 'pilot_pause', payload: pilotPause));
        continue;
      }
      if (inner.startsWith('emotion:')) {
        currentEmotion = inner.substring('emotion:'.length).trim();
        events.add(ParsedTagEvent(kind: 'emotion', payload: currentEmotion));
        continue;
      }
      if (inner.startsWith('pause:')) {
        flushText();
        final ms =
            int.tryParse(inner.substring('pause:'.length).trim()) ?? 0;
        pendingPauseMs = ms > 0 ? ms : 0;
        events.add(ParsedTagEvent(kind: 'pause', payload: '$ms'));
        continue;
      }
      if (inner == 'bold') {
        events.add(ParsedTagEvent(kind: 'fmt_bold_start'));
        continue;
      }
      if (inner == 'endbold') {
        events.add(ParsedTagEvent(kind: 'fmt_bold_end'));
        continue;
      }
      if (inner == 'italic') {
        events.add(ParsedTagEvent(kind: 'fmt_italic_start'));
        continue;
      }
      if (inner == 'enditalic') {
        events.add(ParsedTagEvent(kind: 'fmt_italic_end'));
        continue;
      }
      if (inner == 'whisper') {
        events.add(ParsedTagEvent(kind: 'fmt_whisper_start'));
        continue;
      }
      if (inner == 'endwhisper') {
        events.add(ParsedTagEvent(kind: 'fmt_whisper_end'));
        continue;
      }
      if (inner == 'thought') {
        events.add(ParsedTagEvent(kind: 'fmt_thought_start'));
        continue;
      }
      if (inner == 'endthought') {
        events.add(ParsedTagEvent(kind: 'fmt_thought_end'));
        continue;
      }
      if (inner.startsWith('relationship_update:')) {
        events.add(
            ParsedTagEvent(kind: 'relationship_update', payload: inner));
        continue;
      }
      if (inner.startsWith('skill_unlock:')) {
        final s = inner.substring('skill_unlock:'.length).trim();
        events.add(ParsedTagEvent(kind: 'skill_unlock', payload: s));
        continue;
      }
      if (inner.startsWith('world_event:')) {
        events.add(ParsedTagEvent(
            kind: 'world_event',
            payload: inner.substring('world_event:'.length).trim()));
        continue;
      }
      if (inner.startsWith('faction_change:')) {
        events.add(ParsedTagEvent(kind: 'faction_change', payload: inner));
        continue;
      }

      debugPrint('TagParser: unknown tag skipped /**$inner**/');
    }
    buffer.write(raw.substring(cursor));
    flushText();

    final choiceRegex = RegExp(
      r'/\*\*choice\*\*/\s*([\s\S]*?)(?=/\*\*|$)',
      multiLine: true,
    );
    for (final cm in choiceRegex.allMatches(raw)) {
      final line = cm.group(1)?.trim();
      if (line != null && line.isNotEmpty) choices.add(line);
    }
    final uniqueChoices = <String>[];
    for (final c in choices) {
      if (!uniqueChoices.contains(c)) uniqueChoices.add(c);
    }

    return ParsedScene(
      segments: segments,
      choices: uniqueChoices,
      events: events,
      interactionMode: mode,
      location: location,
      levelUp: levelUp,
      pilotPause: pilotPause,
      chapterEnd: chapterEnd,
    );
  }
}
