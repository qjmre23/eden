import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

const _pilotKey = 'pilot_mode_active';

class PilotToggle extends StatefulWidget {
  const PilotToggle({super.key});

  @override
  State<PilotToggle> createState() => _PilotToggleState();
}

class _PilotToggleState extends State<PilotToggle> {
  bool _on = false;

  @override
  void initState() {
    super.initState();
    SharedPreferences.getInstance().then((p) {
      setState(() => _on = p.getBool(_pilotKey) ?? false);
    });
  }

  Future<void> _set(bool v) async {
    final p = await SharedPreferences.getInstance();
    await p.setBool(_pilotKey, v);
    setState(() => _on = v);
  }

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        const Text('Pilot'),
        Switch(value: _on, onChanged: _set),
      ],
    );
  }
}
