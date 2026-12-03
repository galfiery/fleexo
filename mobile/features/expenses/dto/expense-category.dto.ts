export interface ExpenseCategoryBase {
  id: string;
  code: string;
  description: string;
  isIncome?: boolean;
  ownerId?: string;
  walletId?: string;
  icon: string;
  color: string;
  // Backend-computed: true when this is the caller's own category and it
  // sits beyond their free quota for its kind (0 income / 1 expense)
  // while they aren't Premium. Source of truth is
  // ExpenseCategoriesService.isCategoryLocked — never re-derive this
  // client-side.
  locked?: boolean;
}
