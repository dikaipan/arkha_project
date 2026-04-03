import React, { createContext, useContext, useState, ReactNode } from 'react';

type Language = 'en' | 'id';

interface Translations {
  [key: string]: {
    en: string;
    id: string;
  };
}

export const translations: Translations = {
  // Navigation
  dashboard: { en: 'Dashboard', id: 'Dasbor' },
  ai: { en: 'AI Command', id: 'Komando AI' },
  pulse: { en: 'Pulse', id: 'Pulsa' },
  atlas: { en: 'Atlas', id: 'Atlas' },
  medis: { en: 'Medis', id: 'Medis' },
  vault: { en: 'Vault', id: 'Brankas' },
  akademi: { en: 'Akademi', id: 'Akademi' },
  spectra: { en: 'Spectra', id: 'Spektra' },
  grid: { en: 'Grid', id: 'Grid' },
  sentinel: { en: 'Sentinel', id: 'Sentinel' },
  nexus: { en: 'Nexus', id: 'Nexus' },
  logistics: { en: 'Logistics', id: 'Logistik' },
  atmos: { en: 'Atmos', id: 'Atmos' },

  // System Stats
  core_status: { en: 'Core Status', id: 'Status Inti' },
  nominal: { en: 'NOMINAL', id: 'NOMINAL' },
  load: { en: 'LOAD', id: 'BEBAN' },
  latency: { en: 'LATENCY', id: 'LATENSI' },
  power: { en: 'POWER', id: 'DAYA' },
  mesh: { en: 'MESH', id: 'MESH' },
  uptime: { en: 'UPTIME', id: 'WAKTU AKTIF' },
  node: { en: 'NODE', id: 'NODE' },
  current_module: { en: 'Current Module', id: 'Modul Saat Ini' },

  // Logistics
  resource_tracking: { en: 'Resource Tracking', id: 'Pelacakan Sumber Daya' },
  burn_rate: { en: 'Burn Rate', id: 'Laju Konsumsi' },
  days_remaining: { en: 'Days Remaining', id: 'Sisa Hari' },
  food: { en: 'Food', id: 'Makanan' },
  water: { en: 'Water', id: 'Air' },
  fuel: { en: 'Fuel', id: 'Bahan Bakar' },
  medicine: { en: 'Medicine', id: 'Obat-obatan' },
  stock_alert: { en: 'Stock Alert', id: 'Peringatan Stok' },
  inventory_burn_analysis: { en: 'Inventory & Burn Rate Analysis', id: 'Analisis Inventaris & Laju Konsumsi' },
  add_inventory: { en: 'Add Inventory', id: 'Tambah Inventaris' },
  capacity: { en: 'Capacity', id: 'Kapasitas' },
  day: { en: 'day', id: 'hari' },
  critical_shortage: { en: 'Critical Shortage', id: 'Kekurangan Kritis' },
  fuel_warning: { en: 'Fuel Warning', id: 'Peringatan Bahan Bakar' },
  generate_supply_mission: { en: 'Generate Supply Mission', id: 'Buat Misi Pasokan' },
  supply_history: { en: 'Supply History', id: 'Riwayat Pasokan' },
  medical_shortage_alert: { en: 'Medical supplies below 15% threshold. Restock required within 48 hours.', id: 'Persediaan medis di bawah ambang batas 15%. Perlu diisi ulang dalam 48 jam.' },
  fuel_shortage_alert: { en: 'Fuel reserves at 17%. Recommend reducing non-essential generator usage.', id: 'Cadangan bahan bakar di 17%. Direkomendasikan untuk mengurangi penggunaan generator yang tidak penting.' },
  water_purification: { en: 'Water Purification', id: 'Pemurnian Air' },
  mre_rations: { en: 'MRE Rations', id: 'Ransum MRE' },
  bio_fuel: { en: 'Bio-Fuel', id: 'Bahan Bakar Bio' },

  // Atmos
  env_monitoring: { en: 'Environmental Monitoring', id: 'Pemantauan Lingkungan' },
  radiation: { en: 'Radiation', id: 'Radiasi' },
  air_quality: { en: 'Air Quality', id: 'Kualitas Udara' },
  temperature: { en: 'Temperature', id: 'Suhu' },
  humidity: { en: 'Humidity', id: 'Kelembaban' },
  warning: { en: 'WARNING', id: 'PERINGATAN' },
  safe: { en: 'SAFE', id: 'AMAN' },
  atmos_analysis_desc: { en: 'Atmospheric & Radiation Intelligence', id: 'Intelijen Atmosfer & Radiasi' },
  atmos_shield_active: { en: 'Atmospheric Shield Active', id: 'Perisai Atmosfer Aktif' },
  scanning_anomalies: { en: 'Scanning for anomalies...', id: 'Memindai anomali...' },
  station_info: { en: 'Station Info', id: 'Info Stasiun' },
  station_id: { en: 'Station ID', id: 'ID Stasiun' },
  location: { en: 'Location', id: 'Lokasi' },
  last_calibration: { en: 'Last Calibration', id: 'Kalibrasi Terakhir' },
  run_diagnostics: { en: 'Run Diagnostics', id: 'Jalankan Diagnostik' },

  // Module Descriptions
  ai_desc: { en: 'Local LLM + RAG Knowledge Hub', id: 'LLM Lokal + Pusat Pengetahuan RAG' },
  pulse_desc: { en: 'Mesh Communication (LoRa)', id: 'Komunikasi Mesh (LoRa)' },
  atlas_desc: { en: 'Offline Maps & Topography', id: 'Peta Offline & Topografi' },
  medis_desc: { en: 'Medical Reference & Triage', id: 'Referensi Medis & Triase' },
  vault_desc: { en: 'Offline Wikipedia & Library', id: 'Wikipedia & Perpustakaan Offline' },
  akademi_desc: { en: 'K-12 Offline Education', id: 'Edukasi Offline K-12' },
  spectra_desc: { en: 'Radio Frequency Intelligence', id: 'Intelijen Frekuensi Radio' },
  grid_desc: { en: 'Energy & IoT Monitoring', id: 'Pemantauan Energi & IoT' },
  sentinel_desc: { en: 'AI CCTV Security System', id: 'Sistem Keamanan CCTV AI' },
  nexus_desc: { en: 'Community Mesh Network', id: 'Jaringan Mesh Komunitas' },
  logistics_desc: { en: 'Resource & Supply Tracking', id: 'Pelacakan Sumber Daya & Stok' },
  atmos_desc: { en: 'Environmental & Radiation Monitoring', id: 'Pemantauan Lingkungan & Radiasi' },
  logbook: { en: 'Logbook', id: 'Logbook' },
  logbook_desc: { en: 'Daily Operations Journal', id: 'Jurnal Harian Operasional' },
  calc: { en: 'Calculator', id: 'Kalkulator' },
  calc_desc: { en: 'Survival Resource Calculator', id: 'Kalkulator Sumber Daya Survival' },
  sop: { en: 'Checklists', id: 'Checklist SOP' },
  sop_desc: { en: 'Emergency Procedures & SOPs', id: 'Prosedur Darurat & SOP' },
  morse: { en: 'Signal', id: 'Sinyal' },
  morse_desc: { en: 'Morse & Radio Reference', id: 'Referensi Morse & Radio' },

  // Dashboard
  system_operational: { en: 'System Operational', id: 'Sistem Operasional' },
  resilient_infra: { en: 'Resilient Infrastructure', id: 'Infrastruktur Resilien' },
  command_center: { en: 'Command Center', id: 'Pusat Komando' },
  resilient_mode_desc: { 
    en: 'ARKHA is currently operating in RESILIENT MODE. All local services are synchronized. Mesh network is established with 12 neighboring nodes across the sector.', 
    id: 'ARKHA saat ini beroperasi dalam MODE RESILIEN. Semua layanan lokal disinkronkan. Jaringan mesh terjalin dengan 12 node tetangga di seluruh sektor.' 
  },
  local_storage: { en: 'Local Storage', id: 'Penyimpanan Lokal' },
  lora_mesh: { en: 'LoRa Mesh', id: 'Mesh LoRa' },
  solar_input: { en: 'Solar Input', id: 'Input Surya' },
  system_alerts: { en: 'System Alerts', id: 'Peringatan Sistem' },
  view_all_logs: { en: 'View All Logs', id: 'Lihat Semua Log' },
  operational_modules: { en: 'Operational Modules', id: 'Modul Operasional' },
  active_modules: { en: 'Active Modules', id: 'Modul Aktif' },
  alert_interference: { en: 'Low frequency interference detected', id: 'Interferensi frekuensi rendah terdeteksi' },
  alert_node_disconnected: { en: 'Nexus node "ARKHA-04" disconnected', id: 'Node Nexus "ARKHA-04" terputus' },
  alert_backup_success: { en: 'Daily backup completed successfully', id: 'Cadangan harian berhasil diselesaikan' },

  // Vault
  vault_storage: { en: 'Vault Storage', id: 'Penyimpanan Brankas' },
  capacity_used: { en: 'Capacity Used', id: 'Kapasitas Terpakai' },
  total_files: { en: 'Total Files', id: 'Total Berkas' },
  sync_nodes: { en: 'Sync Nodes', id: 'Node Sinkronisasi' },
  mesh_redundancy: { en: 'Mesh Redundancy', id: 'Redundansi Mesh' },
  replicated: { en: 'Replicated', id: 'Direplikasi' },
  contribute_knowledge: { en: 'Contribute Knowledge', id: 'Kontribusi Pengetahuan' },
  export_index: { en: 'Export Offline Index', id: 'Ekspor Indeks Offline' },
  exporting: { en: 'Exporting...', id: 'Mengekspor...' },
  search_vault: { en: 'Search the Vault (Wikipedia, Books, Manuals)...', id: 'Cari di Brankas (Wikipedia, Buku, Manual)...' },
  recent_books: { en: 'Recent Books', id: 'Buku Terbaru' },
  tech_manuals: { en: 'Technical Manuals', id: 'Manual Teknis' },
  secure_submission: { en: 'Secure Peer-to-Peer Submission', id: 'Pengiriman Peer-to-Peer Aman' },
  select_file: { en: 'Click to select or drag file here', id: 'Klik untuk memilih atau seret berkas ke sini' },
  category: { en: 'Category', id: 'Kategori' },
  urgency: { en: 'Urgency', id: 'Urgensi' },
  start_submission: { en: 'Start Secure Submission', id: 'Mulai Pengiriman Aman' },
  broadcasting: { en: 'Broadcasting to Mesh...', id: 'Menyiarkan ke Mesh...' },
  encrypting: { en: 'Encrypting Data Block...', id: 'Mengenkripsi Blok Data...' },
  submission_verified: { en: 'Submission Verified', id: 'Pengiriman Terverifikasi' },
  return_vault: { en: 'Return to Vault', id: 'Kembali ke Brankas' },

  // Medis
  medis_triage: { en: 'AI Medical Triage', id: 'Triase Medis AI' },
  medis_ref_desc: { en: 'Reference: WHO 2024 Guidelines | Offline Intelligence', id: 'Referensi: Panduan WHO 2024 | Intelijen Offline' },
  emergency_protocol: { en: 'Emergency Protocol', id: 'Protokol Darurat' },
  active: { en: 'ACTIVE', id: 'AKTIF' },
  medical_disclaimer: { en: 'Medical Disclaimer', id: 'Sanggahan Medis' },
  medis_disclaimer_desc: { en: 'Input symptoms below for immediate triage assessment. This is an AI-assisted tool and not a replacement for professional medical judgment.', id: 'Masukkan gejala di bawah ini untuk penilaian triase segera. Ini adalah alat bantu AI dan bukan pengganti penilaian medis profesional.' },
  patient_age: { en: 'Patient Age', id: 'Usia Pasien' },
  years: { en: 'Years', id: 'Tahun' },
  gender: { en: 'Gender', id: 'Jenis Kelamin' },
  male: { en: 'Male', id: 'Laki-laki' },
  female: { en: 'Female', id: 'Perempuan' },
  other: { en: 'Other', id: 'Lainnya' },
  primary_symptoms: { en: 'Primary Symptoms', id: 'Gejala Utama' },
  describe_symptoms: { en: 'Describe symptoms in detail...', id: 'Jelaskan gejala secara detail...' },
  assessment_result: { en: 'Assessment Result', id: 'Hasil Penilaian' },
  analyzing: { en: 'Analyzing...', id: 'Menganalisis...' },
  run_triage: { en: 'Run Triage Assessment', id: 'Jalankan Penilaian Triase' },
  vitals_calculator: { en: 'Vitals Calculator', id: 'Kalkulator Tanda Vital' },
  heart_rate: { en: 'Heart Rate', id: 'Denyut Jantung' },
  oxygen_spo2: { en: 'Oxygen SpO2', id: 'Oksigen SpO2' },
  quick_reference: { en: 'Quick Reference', id: 'Referensi Cepat' },
  dosage_calculator: { en: 'Dosage Calculator', id: 'Kalkulator Dosis' },
  first_aid_procedures: { en: 'First Aid Procedures', id: 'Prosedur Pertolongan Pertama' },
  drug_interaction_check: { en: 'Drug Interaction Check', id: 'Cek Interaksi Obat' },
  search_medis_library: { en: 'Search offline medical library (Wikipedia, Merck Manual, WHO)...', id: 'Cari perpustakaan medis offline (Wikipedia, Merck Manual, WHO)...' },
  search_library: { en: 'Search Library', id: 'Cari Perpustakaan' },

  // Akademi
  akademi_hub: { en: 'Akademi Learning Hub', id: 'Pusat Pembelajaran Akademi' },
  akademi_curriculum_desc: { en: 'Offline Curriculum: K-12 + Survival', id: 'Kurikulum Offline: K-12 + Kelangsungan Hidup' },
  level: { en: 'Level', id: 'Level' },
  progress: { en: 'Progress', id: 'Kemajuan' },
  continue_lesson: { en: 'Continue Lesson', id: 'Lanjutkan Pelajaran' },
  browse_curriculum: { en: 'Browse Full Curriculum', id: 'Telusuri Seluruh Kurikulum' },
  quick_resources: { en: 'Quick Resources', id: 'Sumber Daya Cepat' },
  video_lectures: { en: 'Video Lectures', id: 'Kuliah Video' },
  textbooks: { en: 'Textbooks', id: 'Buku Teks' },
  certifications: { en: 'Certifications', id: 'Sertifikasi' },
  search_lessons: { en: 'Search lessons...', id: 'Cari pelajaran...' },
  study_streak: { en: 'Study Streak', id: 'Runtun Belajar' },
  days: { en: 'Days', id: 'Hari' },
  streak_desc: { en: "Keep it up! You're in the top 5% of active learners this month.", id: 'Pertahankan! Anda berada di 5% teratas pembelajar aktif bulan ini.' },

  // Spectra
  rf_analyzer: { en: 'RF Spectrum Analyzer', id: 'Penganalisis Spektrum RF' },
  signal_intel_desc: { en: 'Real-time Signal Intelligence', id: 'Intelijen Sinyal Real-time' },
  frequency: { en: 'Frequency', id: 'Frekuensi' },
  gain: { en: 'Gain', id: 'Penguatan' },
  signal_detected: { en: 'Signal Detected', id: 'Sinyal Terdeteksi' },
  rf_intelligence: { en: 'RF Intelligence', id: 'Intelijen RF' },
  detected_signal: { en: 'Detected Signal', id: 'Sinyal Terdeteksi' },
  weather_radio: { en: 'Weather Radio', id: 'Radio Cuaca' },
  start_wideband_scan: { en: 'Start Wideband Scan', id: 'Mulai Pemindaian Wideband' },
  active_nodes: { en: 'Active Nodes', id: 'Node Aktif' },
  aprs_desc: { en: 'Automatic Packet Reporting System detected. Origin: ARKHA-02.', id: 'Sistem Pelaporan Paket Otomatis terdeteksi. Asal: ARKHA-02.' },
  noaa_desc: { en: 'Signal strength: Strong. Monitoring for alerts.', id: 'Kekuatan sinyal: Kuat. Memantau peringatan.' },

  // Grid
  energy_grid_monitor: { en: 'Energy Grid Monitor', id: 'Monitor Kisi Energi' },
  energy_source_desc: { en: 'Source: Solar + Battery Bank | Off-Grid Mode', id: 'Sumber: Panel Surya + Bank Baterai | Mode Off-Grid' },
  grid_status: { en: 'Grid Status', id: 'Status Kisi' },
  stable: { en: 'STABLE', id: 'STABIL' },
  solar_array: { en: 'Solar Array', id: 'Larik Surya' },
  battery_bank: { en: 'Battery Bank', id: 'Bank Baterai' },
  system_load: { en: 'System Load', id: 'Beban Sistem' },
  daily_yield: { en: 'Daily Yield', id: 'Hasil Harian' },
  peak_power: { en: 'Peak Power', id: 'Daya Puncak' },
  time_to_empty: { en: 'Time to Empty', id: 'Waktu Hingga Habis' },
  iot_sensor_array: { en: 'IoT Sensor Array', id: 'Larik Sensor IoT' },
  water_tank: { en: 'Water Tank', id: 'Tangki Air' },
  ambient_temp: { en: 'Ambient Temp', id: 'Suhu Sekitar' },
  optimal: { en: 'Optimal', id: 'Optimal' },
  normal: { en: 'Normal', id: 'Normal' },
  good: { en: 'Good', id: 'Baik' },
  optimize_grid: { en: 'Optimize Grid', id: 'Optimalkan Kisi' },
  optimizing: { en: 'Optimizing...', id: 'Mengoptimalkan...' },
  maintenance_alert: { en: 'Water filtration system maintenance due in', id: 'Pemeliharaan sistem filtrasi air jatuh tempo dalam' },

  // Sentinel
  alarm_active: { en: 'ALARM ACTIVE', id: 'ALARM AKTIF' },
  sector: { en: 'SECTOR', id: 'SEKTOR' },
  perimeter_north: { en: 'PERIMETER NORTH', id: 'PERIMETER UTARA' },
  ai_vision_stream_active: { en: 'AI Vision Stream Active', id: 'Aliran Visi AI Aktif' },
  security_intel: { en: 'Security Intel', id: 'Intel Keamanan' },
  recent_events: { en: 'Recent Events', id: 'Peristiwa Terkini' },
  system_status: { en: 'System Status', id: 'Status Sistem' },
  armed: { en: 'Armed', id: 'Bersenjata' },
  ai_detection_active: { en: 'AI Detection: Active', id: 'Deteksi AI: Aktif' },
  nvr_processing_desc: { en: 'Frigate NVR processing 4 streams at 15fps.', id: 'Pemrosesan NVR Frigate 4 aliran pada 15fps.' },
  alarm_triggered: { en: 'ALARM TRIGGERED', id: 'ALARM DIPICU' },
  trigger_alarm: { en: 'Trigger Alarm', id: 'Picu Alarm' },
  review_footage: { en: 'Review Footage', id: 'Tinjau Rekaman' },

  // Nexus
  nexus_mesh_topology: { en: 'Nexus Mesh Topology', id: 'Topologi Mesh Nexus' },
  nexus_protocol_desc: { en: 'Protocol: WireGuard + Syncthing | Layer 3 Mesh', id: 'Protokol: WireGuard + Syncthing | Mesh Lapisan 3' },
  sync_status: { en: 'Sync Status', id: 'Status Sinkronisasi' },
  up_to_date: { en: 'UP TO DATE', id: 'TERKINI' },
  verifying_mesh: { en: 'Verifying Mesh Integrity...', id: 'Memverifikasi Integritas Mesh...' },
  loading_nodes: { en: 'Loading Nexus Nodes...', id: 'Memuat Node Nexus...' },
  active_peers: { en: 'Active Peers', id: 'Rekan Aktif' },
  data_shared: { en: 'Data Shared', id: 'Data Dibagikan' },
  mesh_health: { en: 'Mesh Health', id: 'Kesehatan Mesh' },
  sync_folders: { en: 'Sync Folders', id: 'Folder Sinkronisasi' },
  knowledge_base: { en: 'Knowledge Base', id: 'Basis Pengetahuan' },
  medical_records: { en: 'Medical Records', id: 'Catatan Medis' },
  community_maps: { en: 'Community Maps', id: 'Peta Komunitas' },
  mesh_messages: { en: 'Mesh Messages', id: 'Pesan Mesh' },
  synced: { en: 'Synced', id: 'Tersinkronisasi' },
  syncing: { en: 'Syncing...', id: 'Menyinkronkan...' },
  verify_mesh_integrity: { en: 'Verify Mesh Integrity', id: 'Verifikasi Integritas Mesh' },
  verifying: { en: 'Verifying...', id: 'Memverifikasi...' },
  manage_peers: { en: 'Manage Peers', id: 'Kelola Rekan' },

  // Atlas
  search_atlas_placeholder: { en: 'Search coordinates or POI...', id: 'Cari koordinat atau POI...' },
  topography: { en: 'Topography', id: 'Topografi' },
  routing: { en: 'Routing', id: 'Rute' },
  map_data: { en: 'MAP DATA', id: 'DATA PETA' },
  offline: { en: 'OFFLINE', id: 'LURING' },
  last_sync: { en: 'LAST SYNC', id: 'SINKRONISASI TERAKHIR' },
  latitude: { en: 'LATITUDE', id: 'LINTANG' },
  longitude: { en: 'LONGITUDE', id: 'BUJUR' },
  altitude: { en: 'ALTITUDE', id: 'KETINGGIAN' },
  precision: { en: 'PRECISION', id: 'PRESISI' },
  initializing_atlas: { en: 'Initializing Offline Atlas...', id: 'Menginisialisasi Atlas Luring...' },

  // Pulse
  mesh_signal_monitor: { en: 'Mesh Signal Monitor', id: 'Monitor Sinyal Mesh' },
  mesh_protocol_desc: { en: 'Frequency: 868.5 MHz | Protocol: LoRa', id: 'Frekuensi: 868.5 MHz | Protokol: LoRa' },
  messages_per_hr: { en: 'Messages/Hr', id: 'Pesan/Jam' },
  nearby_nodes: { en: 'Nearby Nodes', id: 'Node Terdekat' },
  scan_for_nodes: { en: 'Scan for Nodes', id: 'Pindai Node' },
  mesh_communications: { en: 'Mesh Communications', id: 'Komunikasi Mesh' },
  tx_power: { en: 'TX POWER', id: 'DAYA TX' },
  scanning_mesh_frequencies: { en: 'Scanning mesh frequencies...', id: 'Memindai frekuensi mesh...' },
  broadcast_placeholder: { en: 'Broadcast to mesh network...', id: 'Siarkan ke jaringan mesh...' },

  // AI
  ai_command_terminal: { en: 'AI Command Terminal', id: 'Terminal Perintah AI' },
  ai_status_desc: { en: 'Status: Online | Model: gemini-3.1-pro-preview', id: 'Status: Daring | Model: gemini-3.1-pro-preview' },
  high_thinking: { en: 'High Thinking', id: 'Berpikir Tinggi' },
  clear_terminal: { en: 'Clear Terminal', id: 'Bersihkan Terminal' },
  intelligence_synthesis: { en: 'Intelligence Synthesis', id: 'Sintesis Intelijen' },
  operator: { en: 'Operator', id: 'Operator' },
  processing_knowledge_hub: { en: 'Processing Knowledge Hub...', id: 'Memproses Hub Pengetahuan...' },
  ai_input_placeholder: { en: 'Enter command or query...', id: 'Masukkan perintah atau kueri...' },
  rag_enabled: { en: 'RAG: Enabled', id: 'RAG: Aktif' },
  local_docs: { en: 'Local Docs', id: 'Dokumen Lokal' },
  press_enter_to_send: { en: 'Press Enter to Send', id: 'Tekan Enter untuk Mengirim' },
  ai_welcome_msg: { en: 'ARKHA AI Command initialized. I am your local intelligence hub. How can I assist with survival coordination or knowledge retrieval today?', id: 'Perintah AI ARKHA diinisialisasi. Saya adalah hub intelijen lokal Anda. Bagaimana saya bisa membantu koordinasi kelangsungan hidup atau pengambilan pengetahuan hari ini?' },

  // Common
  search: { en: 'Search', id: 'Cari' },
  ago: { en: 'ago', id: 'yang lalu' },
  upload: { en: 'Upload', id: 'Unggah' },
  export: { en: 'Export', id: 'Ekspor' },
  settings: { en: 'Settings', id: 'Pengaturan' },
  contribute: { en: 'Contribute Knowledge', id: 'Kontribusi Pengetahuan' },

  // Auth & Setup
  initializing_system: { en: 'INITIALIZING SYSTEM...', id: 'MENGINISIALISASI SISTEM...' },
  login: { en: 'LOGIN', id: 'MASUK' },
  logout: { en: 'Logout', id: 'Keluar' },
  online: { en: 'ONLINE', id: 'DARING' },
  initial_setup: { en: 'INITIAL SETUP', id: 'SETUP AWAL' },
  setup_desc: { en: 'CREATE YOUR LOCAL USER PROFILE. THIS WORKS ENTIRELY OFFLINE - NO INTERNET REQUIRED.', id: 'BUAT PROFIL PENGGUNA LOKAL ANDA. INI BEKERJA SEPENUHNYA LURING - TIDAK PERLU INTERNET.' },
  display_name: { en: 'DISPLAY NAME', id: 'NAMA TAMPILAN' },
  name_placeholder: { en: 'Enter your name', id: 'Masukkan nama Anda' },
  pin_code: { en: 'PIN CODE', id: 'KODE PIN' },
  confirm_pin: { en: 'CONFIRM PIN', id: 'KONFIRMASI PIN' },
  create_account: { en: 'CREATE ACCOUNT', id: 'BUAT AKUN' },
  creating: { en: 'CREATING...', id: 'MEMBUAT...' },
  select_user: { en: 'SELECT USER', id: 'PILIH PENGGUNA' },
  enter_pin: { en: 'Please enter your PIN', id: 'Masukkan PIN Anda' },
  pin_min_length: { en: 'PIN must be at least 4 digits', id: 'PIN minimal 4 digit' },
  pin_mismatch: { en: 'PINs do not match', id: 'PIN tidak cocok' },
  enter_name: { en: 'Please enter your name', id: 'Masukkan nama Anda' },
  invalid_pin: { en: 'Invalid PIN. Please try again.', id: 'PIN tidak valid. Coba lagi.' },
  setup_failed: { en: 'Setup failed. Please try again.', id: 'Setup gagal. Coba lagi.' },
  login_failed: { en: 'Login failed. Please try again.', id: 'Login gagal. Coba lagi.' },
  authenticating: { en: 'AUTHENTICATING...', id: 'MENGAUTENTIKASI...' },
  sign_in_google: { en: 'SIGN IN WITH GOOGLE', id: 'MASUK DENGAN GOOGLE' },
  secure_access: { en: 'SECURE ACCESS PROTOCOL', id: 'PROTOKOL AKSES AMAN' },
  login_desc: { en: 'AUTHENTICATION REQUIRED. ENTER YOUR PIN TO ACCESS.', id: 'AUTENTIKASI DIBUTUHKAN. MASUKKAN PIN ANDA UNTUK MENGAKSES.' },
  ready: { en: 'READY', id: 'SIAP' },
  encryption: { en: 'ENCRYPTION', id: 'ENKRIPSI' },
  status: { en: 'STATUS', id: 'STATUS' },
  resilient_os: { en: 'RESILIENT OS v1.0', id: 'OS RESILIEN v1.0' },
  offline_notice: { en: '100% OFFLINE • NO DATA SENT TO SERVERS', id: '100% LURING • TIDAK ADA DATA DIKIRIM KE SERVER' },

  // Logistics (additional)
  add_item: { en: 'Add Item', id: 'Tambah Item' },
  per_day: { en: 'per day', id: 'per hari' },
  days_left: { en: 'days left', id: 'hari tersisa' },
  critical: { en: 'CRITICAL', id: 'KRITIS' },
  remaining: { en: 'remaining', id: 'tersisa' },
  stock_alerts: { en: 'Stock Alerts', id: 'Peringatan Stok' },
  no_logs: { en: 'No movement logs yet', id: 'Belum ada log pergerakan' },
  movement_history: { en: 'Movement History', id: 'Riwayat Pergerakan' },
  saving: { en: 'Saving...', id: 'Menyimpan...' },
  edit_item: { en: 'Edit Item', id: 'Edit Item' },
  save_changes: { en: 'Save Changes', id: 'Simpan Perubahan' },
  icon_type: { en: 'Icon Type', id: 'Tipe Ikon' },
  item_name: { en: 'Item Name', id: 'Nama Item' },
  current_stock: { en: 'Current Stock', id: 'Stok Saat Ini' },
  max_capacity: { en: 'Max Capacity', id: 'Kapasitas Maks' },
  unit: { en: 'Unit', id: 'Satuan' },
  contributors: { en: 'Contributors', id: 'Kontributor' },
  community_contributions: { en: 'Community Contributions', id: 'Kontribusi Komunitas' },
  no_recent_contributions: { en: 'NO RECENT CONTRIBUTIONS', id: 'TIDAK ADA KONTRIBUSI TERBARU' },
  export_backup: { en: 'Export Backup', id: 'Ekspor Cadangan' },
  per_day_short: { en: '/day', id: '/hari' },
};


interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>('en');

  const t = (key: string) => {
    if (!translations[key]) return key;
    return translations[key][language];
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
