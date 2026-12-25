import { helpUrl, passwordResetUrl } from "@/lib/links";

jest.mock("expo-constants", () => ({ expoConfig: { extra: {} } }));

it("opens the vendor website's reset page", () => {
  expect(passwordResetUrl()).toBe("https://vendor.vergeo5.com/en/reset-password");
});

it("opens the public contact page for help", () => {
  expect(helpUrl()).toBe("https://vergeo5.com/en/contact");
});
