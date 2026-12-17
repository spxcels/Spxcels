import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  updateBrand,
  type UpdateBrandDto,
} from "@/api/brands";

type UpdateBrandVariables = {
  id: number;
  payload: UpdateBrandDto;
};

export function useUpdateBrand() {
  const queryClient =
    useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: UpdateBrandVariables) =>
      updateBrand(id, payload),

    onSuccess: (_brand, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["brands"],
      });

      queryClient.invalidateQueries({
        queryKey: ["brand", variables.id],
      });
    },
  });
}
