import { passwordResetUrl } from "@/lib/links";

jest.mock("expo-constants", () => ({ expoConfig: { extra: {} } }));

it("opens the vendor website's reset page", () => {
  expect(passwordResetUrl()).toBe("https://vendor.vergeo5.com/en/reset-password");
});
