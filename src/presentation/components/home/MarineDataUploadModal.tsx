import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import {
  X,
  CloudUpload,
  FileText,
  CheckCircle2,
  Compass,
  Layers,
  ChevronRight,
  Activity,
  Droplets,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from '../../../utils/haptics';

export interface MarineDataUploadModalProps {
  visible: boolean;
  onClose: () => void;
  onUploadSuccess?: (datasetName: string) => void;
}

type DatasetType = 'ctd' | 'netcdf' | 'glider' | 'biochem';

interface DatasetOption {
  id: DatasetType;
  title: string;
  ext: string;
  desc: string;
  icon: any;
}

const DATASET_OPTIONS: DatasetOption[] = [
  {
    id: 'ctd',
    title: 'CTD Profiler Cast',
    ext: '.csv / .dat',
    desc: 'Conductivity, Temp & Depth depth-indexed vertical profiles',
    icon: Droplets,
  },
  {
    id: 'netcdf',
    title: 'NetCDF Ocean Grid',
    ext: '.nc / .hdf5',
    desc: 'Multi-dimensional SST, Chlorophyll-a & surface currents',
    icon: Layers,
  },
  {
    id: 'glider',
    title: 'Glider / AUV Trajectory',
    ext: '.json / .csv',
    desc: 'Autonomous vehicle waypoints, battery telemetry & salinity',
    icon: Compass,
  },
  {
    id: 'biochem',
    title: 'Biochemical Water Sample',
    ext: '.xlsx / .csv',
    desc: 'Dissolved O₂, Ocean pH, Nitrates & Turbidity measurements',
    icon: Activity,
  },
];

export const MarineDataUploadModal: React.FC<MarineDataUploadModalProps> = ({
  visible,
  onClose,
  onUploadSuccess,
}) => {
  const [selectedType, setSelectedType] = useState<DatasetType>('ctd');
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'parsing' | 'ingesting' | 'done'>('idle');
  const [statusMessage, setStatusMessage] = useState('');

  const handleSelectSample = (type: DatasetType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedType(type);
    if (type === 'ctd') {
      setSelectedFileName('RV_SagarKanya_CTD_Cast_04.csv');
    } else if (type === 'netcdf') {
      setSelectedFileName('INCOIS_SST_Currents_Gridded_2026.nc');
    } else if (type === 'glider') {
      setSelectedFileName('Glider_Alpha_Transect_Goa.json');
    } else {
      setSelectedFileName('Nutrient_pH_Oxygen_Station12.xlsx');
    }
  };

  const handleStartUpload = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const fileName = selectedFileName || 'RV_SagarKanya_CTD_Cast_04.csv';
    setSelectedFileName(fileName);
    setUploadStatus('parsing');
    setStatusMessage('Parsing sensor column headers & time-series indices...');

    setTimeout(() => {
      setUploadStatus('ingesting');
      setStatusMessage('Geo-referencing coordinates to Sector Alpha PFZ model...');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      setTimeout(() => {
        setUploadStatus('done');
        setStatusMessage('Dataset ingested! Live oceanographic model updated.');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        if (onUploadSuccess) {
          onUploadSuccess(fileName);
        }
      }, 1000);
    }, 900);
  };

  const handleReset = () => {
    setUploadStatus('idle');
    setSelectedFileName(null);
    setStatusMessage('');
  };

  const handleCloseModal = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    handleReset();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={handleCloseModal}
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity
          activeOpacity={1}
          style={styles.modalBackdrop}
          onPress={handleCloseModal}
        />

        <View style={styles.modalCard}>
          {/* Top Grab Indicator */}
          <View style={styles.grabPill} />

          {/* Header Row */}
          <View style={styles.headerRow}>
            <View style={styles.headerTextCol}>
              <View style={styles.titleBadgeRow}>
                <Text style={styles.modalTitle}>Upload Marine Data</Text>
                <View style={styles.researchPill}>
                  <Text style={styles.researchPillText}>IN-SITU INGEST</Text>
                </View>
              </View>
              <Text style={styles.modalSubtitle}>
                Calibrate satellite algorithms with CTD, NetCDF or sensor logs
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleCloseModal}
              style={styles.closeButton}
            >
              <X size={16} color="#55708E" strokeWidth={2.4} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {uploadStatus === 'done' ? (
              /* ─── SUCCESS CELEBRATION STATE ─── */
              <View style={styles.successContainer}>
                <View style={styles.successIconRing}>
                  <CheckCircle2 size={38} color="#0066FF" strokeWidth={2.2} />
                </View>
                <Text style={styles.successTitle}>Data Synchronized</Text>
                <Text style={styles.successDesc}>
                  <Text style={{ fontFamily: 'Inter_700Bold', color: '#0E1E38' }}>{selectedFileName}</Text> was successfully validated and integrated into the live oceanographic telemetry layer.
                </Text>

                <View style={styles.successStatsRow}>
                  <View style={styles.successStatItem}>
                    <Text style={styles.successStatVal}>14,200</Text>
                    <Text style={styles.successStatLabel}>Levels Parsed</Text>
                  </View>
                  <View style={styles.successStatDivider} />
                  <View style={styles.successStatItem}>
                    <Text style={styles.successStatVal}>0–250 m</Text>
                    <Text style={styles.successStatLabel}>Depth Span</Text>
                  </View>
                  <View style={styles.successStatDivider} />
                  <View style={styles.successStatItem}>
                    <Text style={styles.successStatVal}>±0.02</Text>
                    <Text style={styles.successStatLabel}>RMS Delta</Text>
                  </View>
                </View>

                <TouchableOpacity
                  activeOpacity={0.82}
                  onPress={handleCloseModal}
                  style={styles.actionPrimaryButton}
                >
                  <LinearGradient
                    colors={['#0066FF', '#0052CC']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.actionPrimaryGradient}
                  >
                    <Text style={styles.actionPrimaryText}>View Ingested Ocean Model</Text>
                    <ChevronRight size={15} color="#FFFFFF" strokeWidth={2.4} />
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={handleReset}
                  style={styles.uploadAnotherButton}
                >
                  <Text style={styles.uploadAnotherText}>Upload Another Dataset</Text>
                </TouchableOpacity>
              </View>
            ) : uploadStatus === 'parsing' || uploadStatus === 'ingesting' ? (
              /* ─── PROCESSING / PARSING STATE ─── */
              <View style={styles.loadingContainer}>
                <View style={styles.loadingWell}>
                  <ActivityIndicator size="large" color="#0066FF" />
                </View>
                <Text style={styles.loadingTitle}>Processing Oceanographic Telemetry</Text>
                <Text style={styles.loadingSubtitle}>{statusMessage}</Text>

                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressBar,
                      { width: uploadStatus === 'parsing' ? '45%' : '90%' },
                    ]}
                  />
                </View>

                <Text style={styles.loadingFileTag}>File: {selectedFileName}</Text>
              </View>
            ) : (
              /* ─── DATASET TYPE SELECTOR & DROPZONE ─── */
              <>
                <Text style={styles.sectionHeaderTitle}>SELECT DATASET FORMAT</Text>
                <View style={styles.formatGrid}>
                  {DATASET_OPTIONS.map((item) => {
                    const isSelected = selectedType === item.id;
                    const IconComp = item.icon;
                    return (
                      <TouchableOpacity
                        key={item.id}
                        activeOpacity={0.8}
                        onPress={() => handleSelectSample(item.id)}
                        style={[
                          styles.formatCard,
                          isSelected && styles.formatCardActive,
                        ]}
                      >
                        <View style={styles.formatCardHeader}>
                          <View
                            style={[
                              styles.formatIconDisc,
                              isSelected && styles.formatIconDiscActive,
                            ]}
                          >
                            <IconComp
                              size={15}
                              color={isSelected ? '#FFFFFF' : '#0066FF'}
                              strokeWidth={2.2}
                            />
                          </View>
                          <Text style={styles.formatExtPill}>{item.ext}</Text>
                        </View>
                        <Text style={[styles.formatCardTitle, isSelected && styles.formatCardTitleActive]}>
                          {item.title}
                        </Text>
                        <Text numberOfLines={2} style={styles.formatCardDesc}>
                          {item.desc}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Metadata Presets */}
                <View style={styles.metadataCard}>
                  <View style={styles.metaRow}>
                    <Text style={styles.metaLabel}>RESEARCH PLATFORM</Text>
                    <Text style={styles.metaVal}>R/V Sagar Kanya (SK-382)</Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Text style={styles.metaLabel}>ZONE COORDINATES</Text>
                    <Text style={styles.metaVal}>15.4989° N, 73.8278° E • Sector Alpha</Text>
                  </View>
                </View>

                {/* File Dropzone */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => handleSelectSample(selectedType)}
                  style={styles.dropzoneContainer}
                >
                  <View style={styles.dropzoneIconDisc}>
                    <CloudUpload size={24} color="#0066FF" strokeWidth={2.2} />
                  </View>
                  <Text style={styles.dropzoneTitle}>
                    {selectedFileName ? selectedFileName : 'Tap to select or drop telemetry file'}
                  </Text>
                  <Text style={styles.dropzoneSub}>
                    {selectedFileName
                      ? 'Ready for validation & assimilation'
                      : 'Accepts .nc, .csv, .dat, .hdf5, .xlsx (Max 250 MB)'}
                  </Text>

                  <View style={styles.dropzoneBrowsePill}>
                    <Text style={styles.dropzoneBrowseText}>
                      {selectedFileName ? 'Change Selected File' : 'Browse Local Files'}
                    </Text>
                  </View>
                </TouchableOpacity>

                {/* Ingest Action Button */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleStartUpload}
                  style={styles.actionPrimaryButton}
                >
                  <LinearGradient
                    colors={['#0066FF', '#0052CC']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.actionPrimaryGradient}
                  >
                    <CloudUpload size={16} color="#FFFFFF" strokeWidth={2.2} />
                    <Text style={styles.actionPrimaryText}>Upload & Ingest Dataset</Text>
                    <ChevronRight size={15} color="#FFFFFF" strokeWidth={2.4} />
                  </LinearGradient>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(10, 25, 45, 0.45)',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalCard: {
    backgroundColor: '#F8FAFD',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    paddingTop: 8,
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    maxHeight: '88%',
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  grabPill: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(215, 230, 245, 0.60)',
    marginBottom: 12,
  },
  headerTextCol: {
    flex: 1,
    paddingRight: 8,
  },
  titleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 17,
    color: '#0E1E38',
    letterSpacing: -0.3,
  },
  researchPill: {
    backgroundColor: 'rgba(0, 102, 255, 0.08)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 0.8,
    borderColor: 'rgba(0, 102, 255, 0.18)',
  },
  researchPillText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 9,
    color: '#0066FF',
    letterSpacing: 0.5,
  },
  modalSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    color: '#55708E',
    marginTop: 3,
  },
  closeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.90)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.90)',
  },
  scrollContent: {
    paddingBottom: 14,
  },
  sectionHeaderTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    color: '#64748B',
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  formatGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  formatCard: {
    width: '48.5%',
    backgroundColor: 'rgba(255, 255, 255, 0.80)',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.80)',
  },
  formatCardActive: {
    backgroundColor: 'rgba(240, 247, 255, 0.95)',
    borderColor: '#0066FF',
    shadowColor: '#0066FF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 2,
  },
  formatCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  formatIconDisc: {
    width: 26,
    height: 26,
    borderRadius: 7,
    backgroundColor: 'rgba(0, 102, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  formatIconDiscActive: {
    backgroundColor: '#0066FF',
  },
  formatExtPill: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9,
    color: '#64748B',
    backgroundColor: 'rgba(241, 245, 249, 0.80)',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  formatCardTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#0E1E38',
    marginBottom: 2,
  },
  formatCardTitleActive: {
    color: '#0066FF',
  },
  formatCardDesc: {
    fontFamily: 'Inter_400Regular',
    fontSize: 9.5,
    color: '#64748B',
    lineHeight: 13,
  },
  metadataCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
    borderRadius: 12,
    padding: 10,
    borderWidth: 0.8,
    borderColor: 'rgba(215, 230, 245, 0.70)',
    marginBottom: 12,
    gap: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9,
    color: '#64748B',
    letterSpacing: 0.4,
  },
  metaVal: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10.5,
    color: '#0E1E38',
  },
  dropzoneContainer: {
    borderWidth: 1.5,
    borderColor: 'rgba(0, 102, 255, 0.35)',
    borderStyle: 'dashed',
    borderRadius: 14,
    backgroundColor: 'rgba(240, 247, 255, 0.50)',
    paddingVertical: 18,
    paddingHorizontal: 12,
    alignItems: 'center',
    marginBottom: 14,
  },
  dropzoneIconDisc: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 102, 255, 0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  dropzoneTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
    color: '#0E1E38',
    textAlign: 'center',
    marginBottom: 3,
  },
  dropzoneSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 10,
  },
  dropzoneBrowsePill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.90)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  dropzoneBrowseText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: '#0066FF',
  },
  actionPrimaryButton: {
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#0066FF',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.20,
    shadowRadius: 6,
    elevation: 3,
    marginBottom: 6,
  },
  actionPrimaryGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  actionPrimaryText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  loadingContainer: {
    paddingVertical: 36,
    alignItems: 'center',
  },
  loadingWell: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(0, 102, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  loadingTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: '#0E1E38',
    marginBottom: 6,
  },
  loadingSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    color: '#55708E',
    textAlign: 'center',
    marginBottom: 16,
    paddingHorizontal: 20,
  },
  progressTrack: {
    width: '80%',
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(215, 230, 245, 0.70)',
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressBar: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: '#0066FF',
  },
  loadingFileTag: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10.5,
    color: '#64748B',
  },
  successContainer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  successIconRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(0, 102, 255, 0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  successTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 17,
    color: '#0E1E38',
    marginBottom: 6,
  },
  successDesc: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#55708E',
    textAlign: 'center',
    paddingHorizontal: 24,
    lineHeight: 18,
    marginBottom: 16,
  },
  successStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.80)',
    marginBottom: 18,
    width: '100%',
    justifyContent: 'space-around',
  },
  successStatItem: {
    alignItems: 'center',
  },
  successStatVal: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
    color: '#0066FF',
  },
  successStatLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 9.5,
    color: '#64748B',
    marginTop: 2,
  },
  successStatDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(215, 230, 245, 0.80)',
  },
  uploadAnotherButton: {
    paddingVertical: 8,
    marginTop: 4,
  },
  uploadAnotherText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#55708E',
  },
});
