export type UiSignupRole = "user" | "vendor";

export const uiRoleToApiRole = (role: UiSignupRole): "user" | "vendor" => {
  return role;                // backend expects lowercase exactly
};
