# Today's Lucky Fortune

GitHub Actions의 **Run workflow** 버튼을 눌러 오늘의 운세와 로또 번호를 담은 GitHub Issue를 생성합니다.

## 설정

저장소 **Settings → Secrets and variables → Actions**에 다음 값을 직접 등록합니다.

| 구분 | 이름 | 설명 |
| --- | --- | --- |
| Repository secret | `GEMINI_API_KEY` | Google Gemini API 키 |
| Repository variable | `GEMINI_MODEL` | 사용 가능한 Gemini 모델 ID (예: `gemini-2.5-flash`) |
| Repository variable | `GEMINI_PROMPT` | 운세 생성에 사용할 프롬프트 (한국어 권장) |

`GEMINI_PROMPT` 예시: `오늘의 종합운, 금전운, 애정운, 건강운과 한 줄 조언을 친근한 말투로 작성해 줘.`

## 실행

1. 저장소의 **Actions** 탭으로 이동합니다.
2. 왼쪽에서 **Today's Lucky Fortune**을 선택합니다.
3. **Run workflow → Run workflow**를 클릭합니다.
4. 실행이 성공하면 **Issues** 탭에 `[오늘의 운세] YYYY-MM-DD` 제목의 이슈가 생성됩니다.

## 동작 원리

- `workflow_dispatch`를 사용해 수동으로만 실행합니다.
- GitHub Actions는 한국시간 날짜를 기준으로 Gemini API에 운세를 요청합니다.
- Node.js의 `node:crypto` 난수 생성기를 사용해 1~45 중 중복 없는 6개 숫자를 추첨하고 오름차순으로 정렬합니다.
- GitHub가 워크플로에 제공하는 `GITHUB_TOKEN`으로 이슈를 생성합니다. 별도 GitHub 토큰을 등록할 필요는 없습니다.
- 동일한 날 재실행하면 **새 이슈가 추가**됩니다. Gemini 호출에 실패하면 이슈를 생성하지 않습니다.

> 운세와 로또 번호는 오락용이며 실제 결과를 예측하지 않습니다.
