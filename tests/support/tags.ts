// One helper gives every test (1) grep tags: @smoke / @regression and @PAY-xxx, and
// (2) a "story" annotation, which the JUnit reporter writes as a <property> for Xray/Jira traceability.
export function meta(story: `PAY-${number}`, suite: 'smoke' | 'regression') {
  return {
    tag: [`@${suite}`, `@${story}`],
    annotation: { type: 'story', description: story },
  };
}
