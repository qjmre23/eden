import 'dart:convert';

class NovelRow {
  NovelRow({
    required this.id,
    required this.title,
    required this.genre,
    this.storySeed,
    required this.createdAt,
    this.activeTimelineId,
  });

  final String id;
  final String title;
  final String genre;
  final String? storySeed;
  final int createdAt;
  final String? activeTimelineId;

  factory NovelRow.fromMap(Map<String, Object?> m) => NovelRow(
        id: m['id']! as String,
        title: m['title']! as String,
        genre: m['genre']! as String,
        storySeed: m['story_seed'] as String?,
        createdAt: m['created_at']! as int,
        activeTimelineId: m['active_timeline_id'] as String?,
      );
}

class CharacterRow {
  CharacterRow({
    required this.id,
    required this.novelId,
    required this.uid,
    required this.displayName,
    this.roleTag,
    this.gender,
    this.portraitPath,
    required this.bubbleColor,
    this.metadataJson,
    this.firstSeenSceneId,
  });

  final String id;
  final String novelId;
  final String uid;
  final String displayName;
  final String? roleTag;
  final String? gender;
  final String? portraitPath;
  final int bubbleColor;
  final String? metadataJson;
  final String? firstSeenSceneId;

  Map<String, dynamic> metadataMap() {
    if (metadataJson == null || metadataJson!.isEmpty) return {};
    try {
      final o = jsonDecode(metadataJson!);
      if (o is Map<String, dynamic>) return o;
      if (o is Map) return Map<String, dynamic>.from(o);
    } catch (_) {}
    return {};
  }

  factory CharacterRow.fromMap(Map<String, Object?> m) => CharacterRow(
        id: m['id']! as String,
        novelId: m['novel_id']! as String,
        uid: m['uid']! as String,
        displayName: m['display_name']! as String,
        roleTag: m['role_tag'] as String?,
        gender: m['gender'] as String?,
        portraitPath: m['portrait_path'] as String?,
        bubbleColor: (m['bubble_color'] as num?)?.toInt() ?? 0xFF6C757D,
        metadataJson: m['metadata_json'] as String?,
        firstSeenSceneId: m['first_seen_scene_id'] as String?,
      );
}
