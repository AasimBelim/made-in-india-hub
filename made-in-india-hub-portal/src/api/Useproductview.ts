import { useEffect } from "react";
import { recordProductViewApi } from "./customer.api";

type Props = {
  productId: number;
  storeId: number;
  userId?: number | null;
  enabled?: boolean; // set false until product data is loaded
};

// Fetches the visitor's public IP then records a product view.
// Respects the backend's 1-hour rate-limit — duplicate calls within
// an hour are silently ignored by the server.
const useProductView = ({ productId, storeId, userId = null, enabled = true }: Props) => {
  useEffect(() => {
    if (!enabled || !productId || !storeId) return;

    const record = async () => {
      try {
        // Use a free, no-auth public IP service
        const ipRes = await fetch("https://api.ipify.org?format=json");
        const { ip } = await ipRes.json();

        await recordProductViewApi({
          productId,
          storeId,
          userId,
          ipAddress: ip,
        });
      } catch {
        // Silently fail — view tracking should never break the page
      }
    };

    record();
  }, [productId, storeId, userId, enabled]);
};

export default useProductView;