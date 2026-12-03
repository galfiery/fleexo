import { handleAppError } from "@/errors/hooks/useAppError";
import { QueryKey, useMutation, useQueryClient } from "@tanstack/react-query";

type InvalidateKeys<TVariables> =
  QueryKey[] | ((variables: TVariables) => QueryKey[]);

interface UseInvalidatingMutationOptions<TData, TVariables> {
  mutationFn: (variables: TVariables) => Promise<TData>;
  /** Query keys to invalidate once the mutation completes. */
  invalidateKeys: InvalidateKeys<TVariables>;
  /**
   * "onSuccess" (default) invalidates only when the mutation succeeds.
   * "onSettled" invalidates regardless of outcome.
   */
  trigger?: "onSuccess" | "onSettled";
  /** Extra logic to run after invalidation, only on success. */
  onSuccess?: (data: TData, variables: TVariables) => void;
}

/**
 * The useMutation + queryClient.invalidateQueries + handleAppError scaffold
 * shared by every simple create/update/delete hook in the app. Hooks whose
 * onSuccess does more than invalidate queries (reading cached data, custom
 * error toasts, etc.) should keep using useMutation directly.
 */
export function useInvalidatingMutation<TData, TVariables>({
  mutationFn,
  invalidateKeys,
  trigger = "onSuccess",
  onSuccess,
}: UseInvalidatingMutationOptions<TData, TVariables>) {
  const queryClient = useQueryClient();

  const invalidate = (variables: TVariables) => {
    const keys =
      typeof invalidateKeys === "function"
        ? invalidateKeys(variables)
        : invalidateKeys;
    keys.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
  };

  const { mutateAsync, isPending } = useMutation<TData, unknown, TVariables>({
    mutationFn,
    onSuccess:
      trigger === "onSuccess"
        ? (data, variables) => {
            invalidate(variables);
            onSuccess?.(data, variables);
          }
        : undefined,
    onSettled:
      trigger === "onSettled"
        ? (_data, _error, variables) => invalidate(variables)
        : undefined,
    onError: handleAppError,
  });

  return { mutateAsync, loading: isPending };
}
