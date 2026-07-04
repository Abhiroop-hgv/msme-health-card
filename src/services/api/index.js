// Public API layer — abstracts away mock vs real backend
// Swap implementations here when Phase 6 Python service is ready

export {
  BUSINESSES,
  getBusinessData,
  findBusinessByPan,
  WORK_QUEUE,
} from './dataService';
