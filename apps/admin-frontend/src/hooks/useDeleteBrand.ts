import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { deleteBrand } from "@/api/brands";

/* =====================================================
   DELETE BRAND
===================================================== */

export function useDeleteBrand() {
  const queryClient =
    useQueryClient();

  return useMutation({
    mutationFn: deleteBrand,

    onSuccess: (_result, brandId) => {
      queryClient.invalidateQueries({
        queryKey: ["brands"],
      });

      queryClient.removeQueries({
        queryKey: ["brand", brandId],
      });
    },
  });
}