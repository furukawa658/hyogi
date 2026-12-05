# Hyogi - Autonomous AI Council

Hyogiは、コーディングエージェントが同じ修正の反復や設計上の分岐で止まったとき、自分から招集する審議ツールである。

主利用者はAIエージェントで、人間は必要に応じて審議を監視する。VS CodeのCopilot Agentから `#convene_ai_council` を呼ぶと、Architect、Critic、Facilitatorの3役が1ラウンドだけ審議し、決定、理由、制約、次工程を返す。

## クイックスタート

1. `ext install ShunsukeF.hyogi` で導入する
2. コマンドパレットから `Hyogi: Initialize Autonomous Council Rules` を実行する
3. 対象の指示ファイルを選び、Copilot Agentの作業中に `#convene_ai_council` を呼ばせる

VS Code LM経路では別のAPIキーを要求しない。stdio MCP経路ではOllamaまたはOpenAI互換APIの設定が必要で、`HYOGI_API_BASE_URL`、`HYOGI_MODEL`、必要に応じて `HYOGI_API_KEY` を環境変数へ指定する。

## 主な機能

- 2回連続の失敗、設計上の分岐、曖昧な仕様をきっかけに自律招集する
- 利用可能なら異なるモデル系統をArchitectとCriticへ割り当てる
- 1ラウンド3役で終了し、無制限会話へ発散しない
- ライブWebviewへ審議を表示する
- `initRules` で管理ブロックを重複なく追記・更新する
- 設定が有効なときだけADR Markdownを保存する

## セキュリティと前提

- APIキーをリポジトリや設定ファイルへ保存しない
- LLM出力をHTMLへ直接挿入せず、Webviewでは `textContent` で表示する
- 未信頼ワークスペースでは動作しない
- VS Code 1.105以降と、少なくとも1つの利用可能なLanguage Modelが必要である

英語版の導入、MCP設定例、コマンド、設定項目は [README.md](README.md) を参照する。
