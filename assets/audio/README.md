# 音声ファイルの配置ルール

以下のフォルダ構成で音声ファイルを配置してください。
`app.js` ではこのパスを参照して再生します。

```
assets/audio/
  young_polite/
    hai.mp3
    haai.mp3
    arigatou.mp3
    okidoki.mp3
    shoushou.mp3
  young_blunt/
    hai.mp3
    haai.mp3
    arigatou.mp3
    okidoki.mp3
    shoushou.mp3
```

## ファイル形式

Web版の再生とオフライン用キャッシュにはMP3を使用します。WAVは元データとして保持し、以前のWeb版からの読み込みにも使います。

元のWAVを更新したときは、同じフォルダのMP3を次の設定で再作成してください。

```sh
ffmpeg -i hai.wav -map 0:a:0 -map_metadata -1 -c:a libmp3lame -q:a 3 hai.mp3
```

配信する音声を変更したときは `sw.js` のキャッシュ名も更新してください。

## セリフ一覧
- `hai`: 「はい」
- `haai`: 「はーい」
- `arigatou`: 「ありがとうございます」
- `okidoki`: 「玄関の前に置いといてください」
- `shoushou`: 「少々お待ちください」

必要に応じて `app.js` 内の `phrases` と `voices` を編集すると、セリフ数・声タイプ数の増減ができます。
