export default {
  async scheduled() {
    const response = await fetch(
      "https://safecircle-codestorm-family.aiagentixz-7026.chatgpt.site/tick",
      { method: "POST", redirect: "error" },
    );
    if (response.status !== 204) throw Error("Clock request failed");
  },
};
