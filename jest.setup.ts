jest.mock("@/lib/demo/demo-mode", () => ({
  ...(jest.requireActual("@/lib/demo/demo-mode") as object),
  isDemoActive: jest.fn(async () => false),
}));