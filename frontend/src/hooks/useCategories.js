import { useCategoryContext } from '../context/CategoryContext';

export function useCategories() {
  return useCategoryContext();
}

export default useCategories;
