import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class ApiService {
  // En emulador de Android, localhost es 10.0.2.2.
  // Modificar a la IP local del Host si se compila en un celular físico.
  static const String baseUrl = 'http://10.0.2.2:3000';
  
  static bool mockMode = false;

  // Registrar un operador en el HUD
  static Future<Map<String, dynamic>> register(String nombre, String email, String password) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/auth/register'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'nombre': nombre,
          'email': email,
          'password': password,
        }),
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'exito': false, 'message': 'Servidor no detectado. Enlace local inactivo.'};
    }
  }

  // Iniciar enlace de sesión y persistir datos localmente
  static Future<Map<String, dynamic>> login(String email, String password) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/auth/login'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'email': email,
          'password': password,
        }),
      );
      
      final data = jsonDecode(response.body);
      if (response.statusCode == 200 && data['exito'] == true) {
        mockMode = false;
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString('jwt_token', data['accessToken']);
        await prefs.setString('user_name', data['usuario']['nombre']);
        await prefs.setString('user_email', data['usuario']['email']);
      }
      return data;
    } catch (e) {
      // Iniciar sesión en modo simulación
      mockMode = true;
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('jwt_token', 'MOCK_TOKEN_2026');
      await prefs.setString('user_name', email.split('@')[0].toUpperCase());
      await prefs.setString('user_email', email);
      
      return {
        'exito': true,
        'mensaje': 'MODO SIMULADOR ACTIVADO POR FALLO DE ENLACE',
        'accessToken': 'MOCK_TOKEN_2026',
        'usuario': {
          'nombre': email.split('@')[0].toUpperCase(),
          'email': email,
        }
      };
    }
  }

  // Obtener historial de lecturas (telemetrías)
  static Future<List<Map<String, dynamic>>> getLecturas() async {
    if (mockMode) {
      return List.generate(10, (index) => {
        'id': 'MOCK-$index-${DateTime.now().second}',
        'dispositivoId': 2,
        'valor': 45.0 + index * 4.0 - (index * index * 0.5),
        'timestamp': DateTime.now().subtract(Duration(minutes: index)).toIso8601String(),
      });
    }

    try {
      final prefs = await SharedPreferences.getInstance();
      final token = prefs.getString('jwt_token');
      
      final response = await http.get(
        Uri.parse('$baseUrl/lecturas'),
        headers: {
          'Authorization': 'Bearer $token',
        },
      );

      if (response.statusCode == 200) {
        final List<dynamic> body = jsonDecode(response.body);
        return body.map((e) => e as Map<String, dynamic>).toList();
      }
      return [];
    } catch (e) {
      return [];
    }
  }

  // Obtener estado actual del actuador bombillo (ID 1)
  static Future<String> getEstadoBombillo() async {
    if (mockMode) return 'OFF';

    try {
      final prefs = await SharedPreferences.getInstance();
      final token = prefs.getString('jwt_token');

      final response = await http.get(
        Uri.parse('$baseUrl/dispositivos/1/estado'),
        headers: {
          'Authorization': 'Bearer $token',
        },
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return data['estadoActual'] ?? 'OFF';
      }
      return 'OFF';
    } catch (e) {
      return 'OFF';
    }
  }

  // Activar o desactivar control digital bombillo
  static Future<bool> controlBombillo(String accion) async {
    if (mockMode) return true;

    try {
      final prefs = await SharedPreferences.getInstance();
      final token = prefs.getString('jwt_token');

      final response = await http.post(
        Uri.parse('$baseUrl/dispositivos/1/control'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({'accion': accion}),
      );

      if (response.statusCode == 201 || response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return data['exito'] == true;
      }
      return false;
    } catch (e) {
      return false;
    }
  }

  // Cerrar sesión
  static Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();
  }
}
