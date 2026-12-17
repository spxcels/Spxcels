import api from "./axios";

export interface PhoneCardImage {
  id: number;
  name: string;
  slug: string;
  cardImage: string | null;
}

export interface UploadCardImageResponse {
  success: boolean;
  message: string;
  model: PhoneCardImage;
}

export interface DeleteCardImageResponse {
  success: boolean;
  message: string;
  model: PhoneCardImage;
}

export async function getCardImage(
  modelId: number,
): Promise<PhoneCardImage> {
  const { data } = await api.get<PhoneCardImage>(
    `/admin/products/phones/models/${modelId}/card-image`,
  );

  return data;
}

export async function uploadCardImage(
  modelId: number,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<UploadCardImageResponse> {
  const formData = new FormData();

  formData.append("image", file);

  const { data } = await api.post<UploadCardImageResponse>(
    `/admin/products/phones/models/${modelId}/card-image`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },

      onUploadProgress: (event) => {
        if (!onProgress || !event.total) {
          return;
        }

        onProgress(
          Math.round(
            (event.loaded / event.total) * 100,
          ),
        );
      },
    },
  );

  return data;
}

export async function deleteCardImage(
  modelId: number,
): Promise<DeleteCardImageResponse> {
  const { data } = await api.delete<DeleteCardImageResponse>(
    `/admin/products/phones/models/${modelId}/card-image`,
  );

  return data;
}