import 'dart:async';
import 'dart:math';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:fl_chart/fl_chart.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../services/api_service.dart';
import '../widgets/neon_button.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  String _operatorName = 'CARRERA';
  String _conexStatus = 'ONLINE';
  
  double _currentSignal = 0.0;
  String _estadoBombillo = 'OFF';
  
  List<Map<String, dynamic>> _lecturas = [];
  List<FlSpot> _spots = [];
  Timer? _telemetryTimer;
  double _timeCounter = 0;

  @override
  void initState() {
    super.initState();
    _cargarDatosOperador();
    
    // Inicializar puntos iniciales en el gráfico
    for (int i = 0; i < 15; i++) {
      _spots.add(FlSpot(i.toDouble(), 40.0 + sin(i) * 10));
    }
    _timeCounter = 15.0;

    // Consultar datos de telemetría y bombillo al arrancar
    _actualizarTelemetria();

    // Loop de actualización periódica (cada 2.5 segundos)
    _telemetryTimer = Timer.periodic(const Duration(milliseconds: 2500), (timer) {
      _actualizarTelemetria();
    });
  }

  @override
  void dispose() {
    _telemetryTimer?.cancel();
    super.dispose();
  }

  // Leer nombre de operador local de SharedPreferences
  Future<void> _cargarDatosOperador() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      _operatorName = (prefs.getString('user_name') ?? 'OPERADOR').toUpperCase();
      _conexStatus = ApiService.mockMode ? 'SIMULADOR' : 'CONECTADO';
    });
  }

  // Efectuar llamadas y refrescar interfaz
  Future<void> _actualizarTelemetria() async {
    final list = await ApiService.getLecturas();
    final estado = await ApiService.getEstadoBombillo();

    double valorActual = 0.0;
    if (list.isNotEmpty) {
      valorActual = double.tryParse(list.first['valor'].toString()) ?? 0.0;
    } else {
      // Valor simulated
      valorActual = 40.0 + sin(_timeCounter / 2.0) * 15.0 + (Random().nextDouble() * 4 - 2);
    }

    setState(() {
      _lecturas = list;
      _estadoBombillo = estado;
      _currentSignal = valorActual;

      // Desplazar puntos en el gráfico
      _spots.removeAt(0);
      _spots.add(FlSpot(_timeCounter, valorActual));
      _timeCounter += 1.0;
    });
  }

  // Activar o desactivar control
  Future<void> _toggleBombillo() async {
    final nuevoEstado = _estadoBombillo == 'ON' ? 'OFF' : 'ON';
    final exito = await ApiService.controlBombillo(nuevoEstado);

    if (exito) {
      setState(() {
        _estadoBombillo = nuevoEstado;
      });
      _mostrarCyberAlerta("COMANDO DESPACHADO: BOMBILLO $nuevoEstado");
    } else {
      _mostrarCyberAlerta("❌ CONTROL INTERRUMPIDO: FALLÓ MQTT");
    }
  }

  // Cyber-toast snackbar
  void _mostrarCyberAlerta(String mensaje) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        backgroundColor: const Color(0xFF111111),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(
          side: const BorderSide(color: Color(0xFFFF4500), width: 1),
          borderRadius: BorderRadius.circular(4),
        ),
        content: Row(
          children: [
            const Icon(Icons.flash_on, color: Color(0xFFFF4500)),
            const SizedBox(width: 15),
            Expanded(
              child: Text(
                mensaje.toUpperCase(),
                style: GoogleFonts.shareTechMono(color: Colors.white, fontSize: 13),
              ),
            ),
          ],
        ),
        duration: const Duration(seconds: 3),
      ),
    );
  }

  // Desconectar operador
  Future<void> _logout() async {
    await ApiService.logout();
    if (mounted) {
      Navigator.pushReplacementNamed(context, '/login');
    }
  }

  @override
  Widget build(BuildContext context) {
    final primaryColor = Theme.of(context).colorScheme.primary;

    return Scaffold(
      appBar: AppBar(
        backgroundColor: const Color(0xFF111111),
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        title: Row(
          children: [
            Container(
              width: 14,
              height: 14,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: ApiService.mockMode ? Colors.amber : const Color(0xFF00FF66),
                boxShadow: [
                  BoxShadow(
                    color: ApiService.mockMode ? Colors.amber : const Color(0xFF00FF66),
                    blurRadius: 8,
                  )
                ]
              ),
            ),
            const SizedBox(width: 12),
            Text(
              'HUD COCKPIT',
              style: GoogleFonts.orbitron(fontSize: 15, fontWeight: FontWeight.bold, letterSpacing: 2),
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.power_settings_new, color: Color(0xFFFF4500)),
            onPressed: _logout,
          )
        ],
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              
              // 1. INFO CARD DE ESTADOS (OPERADOR Y RED)
              _buildSciFiCard(
                title: "ESTADO DE ENLACE DE TELEMETRÍA",
                child: Column(
                  children: [
                    _buildTelemetryStatRow("OPERADOR HUD", _operatorName),
                    const Divider(color: Colors.white10, height: 1),
                    _buildTelemetryStatRow("SISTEMA RED", _conexStatus),
                    const Divider(color: Colors.white10, height: 1),
                    _buildTelemetryStatRow(
                      "VALOR SENSOR", 
                      "${_currentSignal.toStringAsFixed(1)} %",
                      highlight: true
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 18),

              // 2. INTERRUPTOR REMOTO BOMBILLO (ON/OFF NEÓN)
              _buildSciFiCard(
                title: "ACTUADOR DE COMANDO DIGITAL",
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 20),
                  child: Column(
                    children: [
                      Text(
                        'BOMBILLO: ${_estadoBombillo.toUpperCase()}',
                        style: GoogleFonts.shareTechMono(
                          color: _estadoBombillo == 'ON' ? primaryColor : const Color(0xFF888888),
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                          letterSpacing: 2,
                        ),
                      ),
                      const SizedBox(height: 20),
                      
                      // Custom Neon power button
                      NeonButton(
                        active: _estadoBombillo == 'ON',
                        onTap: _toggleBombillo,
                      ),
                    ],
                  ),
                ),
              ),

              const SizedBox(height: 18),

              // 3. GRÁFICA VECTORIAL SENSOR FL_CHART
              _buildSciFiCard(
                title: "ESPECTRÓGRAFO DE SEÑAL ESP32",
                child: Container(
                  height: 220,
                  padding: const EdgeInsets.only(top: 25, right: 20, left: 10, bottom: 5),
                  child: LineChart(
                    LineChartData(
                      gridData: FlGridData(
                        show: true,
                        drawVerticalLine: true,
                        horizontalInterval: 25,
                        verticalInterval: 5,
                        getDrawingHorizontalLine: (val) => FlLine(
                          color: primaryColor.withOpacity(0.06),
                          strokeWidth: 1,
                        ),
                        getDrawingVerticalLine: (val) => FlLine(
                          color: primaryColor.withOpacity(0.06),
                          strokeWidth: 1,
                        ),
                      ),
                      titlesData: FlTitlesData(
                        show: true,
                        rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                        topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                        leftTitles: AxisTitles(
                          sideTitles: SideTitles(
                            showTitles: true,
                            interval: 25,
                            getTitlesWidget: (val, meta) => Text(
                              '${val.toInt()}%',
                              style: GoogleFonts.shareTechMono(color: primaryColor.withOpacity(0.4), fontSize: 10),
                            ),
                            reservedSize: 32,
                          ),
                        ),
                        bottomTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                      ),
                      borderData: FlBorderData(
                        show: true,
                        border: Border.all(color: primaryColor.withOpacity(0.1), width: 1),
                      ),
                      minY: 0,
                      maxY: 100,
                      lineBarsData: [
                        LineChartBarData(
                          spots: _spots,
                          isCurved: true,
                          color: primaryColor,
                          barWidth: 3,
                          isStrokeCapRound: true,
                          dotData: const FlDotData(show: false),
                          belowBarData: BarAreaData(
                            show: true,
                            gradient: LinearGradient(
                              colors: [
                                primaryColor.withOpacity(0.25),
                                primaryColor.withOpacity(0.0),
                              ],
                              begin: Alignment.topCenter,
                              end: Alignment.bottomCenter,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),

              const SizedBox(height: 18),

              // 4. TABLA/LISTADO DE LECTURAS
              _buildSciFiCard(
                title: "REGISTROS EN BUS TELEMETRÍA (MQTT)",
                child: _lecturas.isEmpty
                    ? Container(
                        padding: const EdgeInsets.all(20),
                        child: Center(
                          child: Text(
                            "BUSCANDO FRECUENCIA TELEMÉTRICA...",
                            style: GoogleFonts.shareTechMono(color: const Color(0xFF888888)),
                          ),
                        ),
                      )
                    : ListView.separated(
                        shrinkWrap: true,
                        physics: const NeverScrollableScrollPhysics(),
                        itemCount: min(_lecturas.length, 6),
                        separatorBuilder: (context, index) => const Divider(color: Colors.white10, height: 1),
                        itemBuilder: (context, index) {
                          final lec = _lecturas[index];
                          final idStr = lec['id'].toString().substring(0, min(8, lec['id'].toString().length)).toUpperCase();
                          final valStr = double.tryParse(lec['valor'].toString())?.toStringAsFixed(1) ?? '0.0';
                          
                          return Container(
                            padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
                            decoration: const BoxDecoration(
                              border: Border(
                                left: BorderSide(color: Color(0xFFFF4500), width: 3),
                              ),
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  "[$idStr]",
                                  style: GoogleFonts.shareTechMono(color: primaryColor, fontWeight: FontWeight.bold),
                                ),
                                Text(
                                  lec['dispositivoId'] == 2 ? "SENSOR_SIGNAL" : "BOMBILLO_ACT",
                                  style: GoogleFonts.shareTechMono(color: Colors.white70),
                                ),
                                Text(
                                  "$valStr %",
                                  style: GoogleFonts.shareTechMono(color: Colors.white, fontWeight: FontWeight.bold),
                                ),
                              ],
                            ),
                          );
                        },
                      ),
              ),

            ],
          ),
        ),
      ),
    );
  }

  // Método modular para construir Cards/Paneles con la visual HUD futurista
  Widget _buildSciFiCard({required String title, required Widget child}) {
    final primaryColor = Theme.of(context).colorScheme.primary;
    
    return Container(
      decoration: BoxDecoration(
        color: const Color(0xFF111111).withOpacity(0.8),
        border: Border(
          top: BorderSide(color: primaryColor, width: 2.5),
          left: BorderSide(color: primaryColor.withOpacity(0.15), width: 1),
          right: BorderSide(color: primaryColor.withOpacity(0.15), width: 1),
          bottom: BorderSide(color: primaryColor.withOpacity(0.15), width: 1),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Título de sección de la Tarjeta
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
            decoration: BoxDecoration(
              border: Border(bottom: BorderSide(color: primaryColor.withOpacity(0.15), width: 1)),
              color: primaryColor.withOpacity(0.03),
            ),
            child: Row(
              children: [
                Container(
                  width: 3,
                  height: 12,
                  color: primaryColor,
                ),
                const SizedBox(width: 8),
                Text(
                  title.toUpperCase(),
                  style: GoogleFonts.orbitron(
                    fontSize: 10,
                    fontWeight: FontWeight.bold,
                    letterSpacing: 2,
                    color: primaryColor,
                  ),
                ),
              ],
            ),
          ),
          child,
        ],
      ),
    );
  }

  // Fila de telemetría de estadísticas
  Widget _buildTelemetryStatRow(String label, String value, {bool highlight = false}) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: GoogleFonts.rajdhani(color: const Color(0xFF888888), fontSize: 13, letterSpacing: 1),
          ),
          Text(
            value,
            style: GoogleFonts.shareTechMono(
              color: highlight ? const Color(0xFFFF4500) : Colors.white,
              fontSize: highlight ? 18 : 14,
              fontWeight: FontWeight.bold,
              shadows: highlight ? [const Shadow(color: Color(0xFFFF4500), blurRadius: 4)] : null,
            ),
          ),
        ],
      ),
    );
  }
}
