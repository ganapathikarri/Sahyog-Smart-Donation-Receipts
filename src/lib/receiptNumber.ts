import { MODES, TYPES, type DonationType, type PaymentMode } from './types';

/**
 * Receipt number = payment code + category code + global serial, e.g. AB-DN-0001.
 * The serial is ONE sequence shared by every bank and category. Changing the bank or
 * category changes only the prefix, never the serial.
 */
export const formatSerial = (serial: number) => String(serial).padStart(4, '0');

export const formatReceiptNo = (mode: PaymentMode, type: DonationType, serial: number) =>
  `${MODES[mode].code}-${TYPES[type].code}-${formatSerial(serial)}`;
