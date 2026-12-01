/** Styles for the "Name Your Group" bottom sheet. */
import { StyleSheet } from 'react-native';
import { font, radius } from '../../../../shared/theme/theme';

export const styles = StyleSheet.create({
  flex: { flex: 1 },
  redShadow: {
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 32,
  },
  modalHandle: {
    width: 40,
    height: 5,
    borderRadius: radius.pill,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    ...font('extrabold', 22, 28),
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  modalSub: {
    ...font('regular', 14, 20),
    marginBottom: 20,
  },
  textInput: {
    ...font('semibold', 15),
    height: 50,
    borderRadius: radius.control,
    paddingHorizontal: 14,
    borderWidth: 1,
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  modalBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 50,
    borderRadius: radius.pill,
    gap: 8,
  },
  modalBtnText: {
    ...font('extrabold', 15),
  },
});
