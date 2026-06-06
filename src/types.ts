declare global {
  interface Window {
    recaptchaVerifier: any;
  }
}

export type PaymentMethod = "Cash" | "Card" | "UPI" | "Other";
export type Sport = "Archery" | "Shooting" | "Darts" | "RC Cars" | "Archery Professional Course" | "Shooting Professional Course";

export interface SaleItem {
  sport: Sport;
  price: number;
  qty: number;
}

export interface DailyBalance {
  id?: string;
  dateId: string; // YYYY-MM-DD
  openingBalance: number;
  updatedAt: any;
}

export interface Sale {
  id?: string;
  customerName: string;
  contactNumber: string;
  whatsappNumber: string;
  emailId: string;
  paymentMethod: PaymentMethod;
  items: SaleItem[];
  totalAmount: number;
  onxShare: number;
  jrhShare: number;
  createdAt: any; // Firestore Timestamp
}
