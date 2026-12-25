# Hyogi - AIエージェント用サーキットブレーカーと評議会

失敗した直し方を同じく繰り返す前に、HyogiがAIエージェントを止める。エージェントは次に試す一手を比べ、コードを書き直す。困った時はまず止まり、次の方法を比べ、よい方法を選ぶ。同じ壊れ方が続くなら、先に止まる。

2回連続の修正失敗、大きな設計分岐、曖昧な仕様では、エージェントは `#convene_ai_council` を呼び出す。Architectが実装案を示し、Criticがリスクと反例を確認する。Facilitatorが決定、理由、制約、次工程を1つのJSONへまとめる。審議の全文はVS Codeのライブモニターで確認できる。

英語版: [README.md](README.md)

> **新規導入:** `ShunsukeF.shintoghi`をインストールする。HyogiはAgent Guardians内でShintoghi、ContextTrim、THINK-X-RAYと一緒に保守される。単独版`ShunsukeF.hyogi`はMarketplaceで掲載終了済みで、既存インストールの互換IDだけを維持する。`convene_ai_council`、コマンド、設定、MCP動作は変更しない。

## クイックスタート

### VS CodeとGitHub Copilot Agent

1. 拡張機能をインストールする

   ```text
   ext install ShunsukeF.shintoghi
   ```

2. コマンドパレットから `Hyogi: Initialize Autonomous Council Rules` を実行し、更新対象の指示ファイルを選ぶ
3. Copilot Agentモードで作業し、2回失敗した時または設計分岐に入った時に `#convene_ai_council` を使う

VS Code LM経路は、VS Codeから利用できるモデルを使う。Hyogi専用のAPIキーは不要である。

### stdio MCP

MCPクライアントからローカルプロセスとして呼び出す場合は、OpenAI互換APIまたはローカルOllamaを設定する。

```json
{
  "mcpServers": {
    "hyogi": {
      "command": "node",
      "args": ["/path/to/extension/dist/mcp-server.js"],
      "env": {
        "HYOGI_API_BASE_URL": "http://localhost:11434/v1",
        "HYOGI_MODEL": "qwen2.5-coder:7b"
      }
    }
  }
}
```

認証が必要な外部APIを使う場合は、`HYOGI_API_KEY` をプロセス環境変数へ指定する。Hyogiは認証値をファイルへ保存しない。

## 導入前と導入後

- 導入前: 修正失敗のたびに近い案を追加し、試行と議論をメインエージェントの作業へ重ねる
- 導入後: 同じ失敗、設計分岐、曖昧な要件を1ラウンドの3役審議へ渡し、決定・制約・実行順を受け取る

Hyogiは修正の正しさや性能改善を保証しない。結果を検証して次工程を選ぶのは呼出元のエージェントである。

## 主な機能

- **1ラウンドの有界な審議**: Architect、Critic、Facilitatorを1ラウンドだけ実行し、会議を無制限に広げない
- **利用可能な場合の異種モデル割当**: ArchitectとCriticへ異なるモデル系統を優先し、1系統しかない場合は利用可能なモデルだけで実行する
- **エージェントからのネイティブ呼出し**: VS Code Language Model ToolとMCP Toolとして、コーディングエージェントから呼び出せる
- **冪等なブレーカールール追加**: 指示ファイルへ管理ブロックを重複なく追加・更新する
- **任意のADR出力**: 既定では無効で、設定した場合だけ決定と全文記録を保存する
- **ライブ監視画面**: モデル出力を生HTMLとして埋め込まず、`textContent` で表示する

## コマンドと設定

| 種別 | 名前 | 動作 |
| :--- | :--- | :--- |
| Language Model Tool | `convene_ai_council` | 3役の審議を実行し、構造化された判断を返す |
| コマンド | `Hyogi: Open Council Monitor` | ライブ監視画面を開く |
| コマンド | `Hyogi: Initialize Autonomous Council Rules` | 管理対象のサーキットブレーカールールを追加・更新する |
| 設定 | `hyogi.autoExportAdr` | 自動ADR出力を制御する。既定値は`false` |
| 設定 | `hyogi.adrDirectory` | ワークスペース相対のADR保存先を指定する。既定値は`docs/adr` |

## 動作要件、プライバシー、制限

- VS Code 1.105.0以降が必要である
- Language Model Tool経路では、利用可能なLanguage Modelとプロバイダーの同意が必要である
- MCP経路ではOpenAI互換APIが必要である。ローカルOllamaは同じ端末内で利用でき、外部APIを使う場合はAPI提供者へ評議内容が送信される
- HyogiはAPIキーを同梱・保存しない。ADRは出力設定が有効な場合、または明示的に要求した場合だけ保存する
- 指示ファイルとADRを書き込めるため、未信頼ワークスペースでは動作しない
- 評議結果は呼出元エージェント向けの提案であり、修正内容の正しさを保証するものではない

## 問合せ先

- Marketplace: https://marketplace.visualstudio.com/items?itemName=ShunsukeF.shintoghi
- Issue: https://github.com/furukawa658/hyogi/issues
- 変更履歴: [CHANGELOG.md](CHANGELOG.md)
- ライセンス: [MIT](LICENSE)
