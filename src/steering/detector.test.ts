import { describe, expect, it } from "vitest";
import { detectSteering } from "./detector.js";

describe("steering detector", () => {
  it("detects search and analyze directives from upstream keyword set", () => {
    const result = detectSteering("please search and analyze this architecture");
    expect(result.directives).toContain("search");
    expect(result.directives).toContain("analyze");
  });

  it("detects ultrawork keyword and recommends sisyphus-family mode", () => {
    const result = detectSteering("ulw implement this end-to-end and keep going");
    expect(result.directives).toContain("ultrawork");
    expect(["sisyphus", "hephaestus"]).toContain(result.recommendedMode);
  });

  it("supports multilingual keywords", () => {
    const result = detectSteering("분석하고 검색해서 원인 찾아줘");
    expect(result.directives).toContain("search");
    expect(result.directives).toContain("analyze");
  });

  it("captures added thesaurus-style keywords", () => {
    const result = detectSteering("comb through logs and appraise the failure pattern");
    expect(result.directives).toContain("search");
    expect(result.directives).toContain("analyze");
  });
});
