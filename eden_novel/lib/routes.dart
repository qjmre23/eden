import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'core/model_path_util.dart';
import 'screens/characters/character_panel.dart';
import 'screens/chapters/chapter_history_screen.dart';
import 'screens/genre/genre_picker_screen.dart';
import 'screens/inventory/inventory_panel.dart';
import 'screens/model/model_setup_screen.dart';
import 'screens/novel/novel_selection_screen.dart';
import 'screens/progression/level_up_overlay.dart';
import 'screens/progression/skill_tree_screen.dart';
import 'screens/settings/settings_screen.dart';
import 'screens/story/story_screen.dart';
import 'screens/timeline/timeline_branch_screen.dart';
import 'screens/world/world_panel.dart';
import 'screens/status/status_panel.dart';

Future<String?> _modelGuard() async {
  final path = await resolveStoredModelPath();
  if (path == null || path.isEmpty) return '/model-setup';
  return null;
}

final goRouterProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    initialLocation: '/novels',
    errorBuilder: (context, state) => Scaffold(
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Text(
            'Route not found: ${state.uri}',
            textAlign: TextAlign.center,
          ),
        ),
      ),
    ),
    redirect: (context, state) async {
      final loc = state.uri.path;
      if (loc == '/model-setup') return null;
      return _modelGuard();
    },
    routes: [
      GoRoute(
        path: '/model-setup',
        builder: (c, s) => const ModelSetupScreen(),
      ),
      GoRoute(
        path: '/novels',
        builder: (c, s) => const NovelSelectionScreen(),
      ),
      GoRoute(
        path: '/genre-picker',
        builder: (c, s) => const GenrePickerScreen(),
      ),
      GoRoute(
        path: '/story/:novelId',
        builder: (c, s) {
          final id = s.pathParameters['novelId']!;
          return StoryScreen(novelId: id);
        },
      ),
      GoRoute(
        path: '/characters/:novelId',
        builder: (c, s) =>
            CharacterPanel(novelId: s.pathParameters['novelId']!),
      ),
      GoRoute(
        path: '/status/:novelId',
        builder: (c, s) => StatusPanel(novelId: s.pathParameters['novelId']!),
      ),
      GoRoute(
        path: '/world/:novelId',
        builder: (c, s) => WorldPanel(novelId: s.pathParameters['novelId']!),
      ),
      GoRoute(
        path: '/inventory/:novelId',
        builder: (c, s) =>
            InventoryPanel(novelId: s.pathParameters['novelId']!),
      ),
      GoRoute(
        path: '/chapters/:novelId',
        builder: (c, s) =>
            ChapterHistoryScreen(novelId: s.pathParameters['novelId']!),
      ),
      GoRoute(
        path: '/skill-tree/:novelId',
        builder: (c, s) =>
            SkillTreeScreen(novelId: s.pathParameters['novelId']!),
      ),
      GoRoute(
        path: '/timeline/:novelId',
        builder: (c, s) =>
            TimelineBranchScreen(novelId: s.pathParameters['novelId']!),
      ),
      GoRoute(
        path: '/settings',
        builder: (c, s) => const SettingsScreen(),
      ),
      GoRoute(
        path: '/level-up',
        builder: (c, s) {
          final extra = s.extra as Map<String, dynamic>?;
          return LevelUpOverlay(payload: extra ?? const {});
        },
      ),
    ],
  );
});
