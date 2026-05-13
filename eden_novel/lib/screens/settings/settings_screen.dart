import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../core/constants.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Settings')),
      body: FutureBuilder<SharedPreferences>(
        future: SharedPreferences.getInstance(),
        builder: (context, snap) {
          if (!snap.hasData) {
            return const Center(child: CircularProgressIndicator());
          }
          final p = snap.data!;
          final path = p.getString(EdenConstants.modelPathKey);
          return ListView(
            children: [
              ListTile(
                title: const Text('Model path'),
                subtitle: Text(path ?? '(none)'),
              ),
              ListTile(
                title: const Text('Clear model path (setup again)'),
                onTap: () async {
                  await p.remove(EdenConstants.modelPathKey);
                  if (context.mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        content: Text('Returning to model setup.'),
                      ),
                    );
                    context.go('/model-setup');
                  }
                },
              ),
              const ListTile(
                title: Text('Theme'),
                subtitle: Text('Dark (default)'),
              ),
            ],
          );
        },
      ),
    );
  }
}
