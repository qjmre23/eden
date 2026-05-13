import 'dart:io';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:path_provider/path_provider.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../core/constants.dart';
import '../../core/utils.dart';
import '../../providers.dart';

class ModelSetupScreen extends ConsumerStatefulWidget {
  const ModelSetupScreen({super.key});

  @override
  ConsumerState<ModelSetupScreen> createState() => _ModelSetupScreenState();
}

class _ModelSetupScreenState extends ConsumerState<ModelSetupScreen> {
  final _dio = Dio();
  String? _error;
  bool _busy = false;
  double _progress = 0;
  int _received = 0;
  int _total = 0;
  double _speedBps = 0;
  DateTime? _started;

  static const _approxTotalBytes = 9 * 1024 * 1024 * 1024; // ~9 GB UI cap

  Future<void> _requestStorage() async {
    if (Platform.isAndroid) {
      await Permission.storage.request();
      await Permission.manageExternalStorage.request();
    }
  }

  Future<void> _download() async {
    setState(() {
      _busy = true;
      _error = null;
      _progress = 0;
      _received = 0;
      _total = 0;
      _speedBps = 0;
      _started = DateTime.now();
    });
    try {
      final dir = await getApplicationDocumentsDirectory();
      final folder = Directory('${dir.path}/models');
      if (!await folder.exists()) await folder.create(recursive: true);
      final outPath = '${folder.path}/${EdenConstants.modelFileName}';
      final tmpPath = '$outPath.part';
      final tmp = File(tmpPath);
      if (await tmp.exists()) await tmp.delete();

      await _dio.download(
        EdenConstants.modelDownloadUrl,
        tmpPath,
        onReceiveProgress: (c, t) {
          final now = DateTime.now();
          final started = _started ?? now;
          final elapsed = now.difference(started).inMilliseconds / 1000.0;
          setState(() {
            _received = c;
            _total = t;
            if (elapsed > 0.2) {
              _speedBps = c / elapsed;
            }
            _progress = t > 0 ? c / t : 0;
          });
        },
        options: Options(
          receiveTimeout: const Duration(days: 1),
          sendTimeout: const Duration(seconds: 60),
        ),
      );

      final f = File(tmpPath);
      if (!await f.exists() || await f.length() == 0) {
        throw Exception('Downloaded file missing or empty.');
      }
      await f.rename(outPath);
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(EdenConstants.modelPathKey, outPath);

      // Attempt to load into memory
      await ref.read(modelServiceProvider).loadModel(outPath);

      if (!mounted) return;
      setState(() => _busy = false);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Model downloaded and loaded.')),
      );
      await Future<void>.delayed(const Duration(milliseconds: 800));
      if (!mounted) return;
      context.go('/novels');
    } catch (e) {
      setState(() {
        _busy = false;
        _error = 'Download error: $e';
      });
    }
  }

  Future<void> _scanExternal() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await _requestStorage();

      // Comprehensive list of storage roots
      final roots = [
        '/storage/emulated/0',
        '/storage/0',
        '/sdcard',
        '/mnt/sdcard',
        '/storage/self/primary',
      ];

      final subDirs = ['models', 'Download', 'Documents'];
      final possiblePaths = <String>{};

      for (final root in roots) {
        possiblePaths.add('$root/');
        for (final sub in subDirs) {
          possiblePaths.add('$root/$sub/');
        }
      }

      final foundGgufs = <File>[];
      final searchedDirs = <String>[];

      for (final p in possiblePaths) {
        try {
          final d = Directory(p);
          if (await d.exists()) {
            searchedDirs.add(p);
            final files = d.listSync().whereType<File>().where((f) => f.path.toLowerCase().endsWith('.gguf'));
            foundGgufs.addAll(files);
          }
        } catch (_) {}
      }

      if (foundGgufs.isEmpty) {
        setState(() {
          _busy = false;
          _error = 'No .gguf files found in common folders. '
              'Searched: ${searchedDirs.take(3).join(", ")}... '
              'Please ensure the app has "All Files Access" and the file is in a folder named "models" or "Download".';
        });
        return;
      }

      if (!mounted) return;
      // Remove duplicates by path
      final uniqueGgufs = { for (var f in foundGgufs) f.path : f }.values.toList();

      final chosen = await showDialog<File>(
        context: context,
        builder: (c) => SimpleDialog(
          title: const Text('Select GGUF Model'),
          children: uniqueGgufs
              .map(
                (f) => SimpleDialogOption(
                  onPressed: () => Navigator.pop(c, f),
                  child: Text(
                    '${f.uri.pathSegments.last}\n'
                    'Location: ${f.parent.path}\n'
                    'Size: ${(f.lengthSync() / (1024 * 1024)).toStringAsFixed(1)} MB',
                    style: const TextStyle(fontSize: 12),
                  ),
                ),
              )
              .toList(),
        ),
      );

      if (chosen == null) {
        setState(() => _busy = false);
        return;
      }

      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(EdenConstants.modelPathKey, chosen.path);

      // Attempt to load into memory immediately
      try {
        await ref.read(modelServiceProvider).loadModel(chosen.path);
      } catch (e) {
        setState(() {
          _busy = false;
          _error = 'Selected file found but failed to load: $e. Check if it is a valid GGUF.';
        });
        return;
      }

      setState(() => _busy = false);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Model linked and loaded.')),
      );
      context.go('/novels');
    } catch (e) {
      setState(() {
        _busy = false;
        _error = 'Error scanning for models: $e';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final totalDisplay = _total > 0 ? _total : _approxTotalBytes;
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const SizedBox(height: 24),
              Text(
                'Eden Novel',
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.headlineMedium,
              ),
              const SizedBox(height: 8),
              Text(
                'Local AI Narrator Setup',
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 32),
              if (_busy) ...[
                const Center(child: CircularProgressIndicator()),
                const SizedBox(height: 24),
                if (_total > 0) ...[
                  LinearProgressIndicator(value: _progress),
                  const SizedBox(height: 12),
                  Text(
                    '${(100 * _progress).toStringAsFixed(1)}%  '
                    '${estimateGbFromBytes(_received).toStringAsFixed(2)} GB / '
                    '${estimateGbFromBytes(totalDisplay).toStringAsFixed(2)} GB',
                    textAlign: TextAlign.center,
                  ),
                ] else
                  const Text('Initializing model...', textAlign: TextAlign.center),
              ],
              if (_error != null) ...[
                const SizedBox(height: 16),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: Colors.redAccent.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(_error!, style: const TextStyle(color: Colors.redAccent, fontSize: 13)),
                ),
              ],
              const Spacer(),
              FilledButton.icon(
                onPressed: _busy ? null : _download,
                icon: const Icon(Icons.download),
                label: const Text('Download Default Model (9GB)'),
              ),
              const SizedBox(height: 12),
              OutlinedButton.icon(
                onPressed: _busy ? null : _scanExternal,
                icon: const Icon(Icons.folder_open),
                label: const Text('Check Device for GGUF Models'),
              ),
              const SizedBox(height: 24),
              TextButton(
                onPressed: () => openAppSettings(),
                child: const Text('Open System Settings (Grant Permissions)'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
