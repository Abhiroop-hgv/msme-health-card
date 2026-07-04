import lakshmiData from "../mock/lakshmi_garments.json";
import sharmaData from "../mock/sharma_traders.json";

export const BUSINESSES = [
  { id: "BIZ001", label: "Lakshmi Garments", data: lakshmiData },
  { id: "BIZ002", label: "Sharma Traders", data: sharmaData },
];

export function getBusinessData(id) {
  return BUSINESSES.find((b) => b.id === id)?.data ?? null;
}

export function findBusinessByPan(pan) {
  const normalized = pan.trim().toUpperCase();
  return BUSINESSES.find((b) => b.data.business.pan === normalized) ?? null;
}

// Officer work queue — applications pending review.
// The two fixture businesses are actionable; the rest are display-only rows
// whose data pulls are still "in progress".
export const WORK_QUEUE = [
  {
    id: "BIZ001",
    name: "Lakshmi Garments",
    pan: "AABCL1234M",
    amount: 1500000,
    applied_on: "2026-06-28",
    status: "READY_FOR_REVIEW",
    sector: "Textile & Apparel",
    city: "Surat, Gujarat",
  },
  {
    id: "BIZ002",
    name: "Sharma Traders",
    pan: "AADCS5678P",
    amount: 2500000,
    applied_on: "2026-06-30",
    status: "READY_FOR_REVIEW",
    sector: "General Trade",
    city: "Delhi",
  },
  {
    id: "BIZ003",
    name: "Patel Agro Suppliers",
    pan: "AAFCP9012K",
    amount: 800000,
    applied_on: "2026-07-02",
    status: "DATA_PULL_IN_PROGRESS",
    sector: "Agri Inputs",
    city: "Rajkot, Gujarat",
  },
  {
    id: "BIZ004",
    name: "Noor Electricals",
    pan: "AAHCN3456J",
    amount: 1200000,
    applied_on: "2026-07-03",
    status: "DATA_PULL_IN_PROGRESS",
    sector: "Electrical Goods",
    city: "Hyderabad",
  },
];
