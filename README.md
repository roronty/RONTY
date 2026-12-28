# RONTY HOUSE

[홈페이지](https://roronty.github.io/RONTY/) · [편집 화면](https://roronty.github.io/RONTY/admin.html) · [변경 기록](https://github.com/roronty/RONTY/commits/main/)

## 관리자 연결

홈페이지 오른쪽 아래 **A** 또는 **Start → Admin**을 누릅니다. [관리자 화면](https://roronty.github.io/RONTY/admin.html)은 유튜브 스크립트를 실행하지 않습니다.

1. [GitHub에서 Fine-grained token 발급](https://github.com/settings/personal-access-tokens/new?name=RONTY%20HOUSE&target_name=roronty&contents=write) 화면에서 만료일을 정하고 **Only select repositories → roronty/RONTY** 하나만 선택하세요.
2. **Contents → Read and write**를 허용합니다. 자동으로 지정되는 Metadata 읽기 권한은 그대로 두세요. 다른 권한은 필요 없습니다.
3. **Generate token**을 누른 뒤 안전한 비밀번호 관리자에 보관하세요. 토큰은 저장소 코드도 변경할 수 있으므로 채팅, 글 본문, 저장소에 절대 올리지 마세요. 분실하거나 노출되면 [GitHub 설정](https://github.com/settings/personal-access-tokens)에서 즉시 폐기하세요.
4. 주소가 정확히 https://roronty.github.io/RONTY/admin.html 인지 확인한 뒤 관리자 화면에 입력하세요. 개인 기기에서는 **이 브라우저에서 로그인 유지**를 체크하고 연결하면 브라우저를 다시 열어도 자동으로 인증됩니다. 체크하지 않으면 이 페이지를 벗어날 때 연결이 끊깁니다.
5. **로그아웃**하면 이 브라우저에 저장한 로그인 정보가 삭제됩니다. GitHub 토큰 자체는 만료 또는 폐기될 때까지 유효합니다. 자동 연결이 실패한 경우 **저장된 로그인 삭제**를 사용할 수 있습니다.

로그인 유지를 선택하면 암호화된 토큰과 복호화에 사용할 키가 같은 브라우저의 IndexedDB에 보관됩니다. 같은 브라우저 프로필을 쓰는 사람이나 같은 출처(roronty.github.io)에서 실행되는 스크립트도 이 권한을 사용할 수 있으므로 공용 기기나 신뢰할 수 없는 환경에서는 선택하지 마세요. 사이트 데이터 삭제, 시크릿 창 종료, 토큰 만료 후에는 재인증해야 합니다.

## 공개 사이트 수정하기

- Music Player에 유튜브 영상 주소를 순서대로 최대 5개 입력합니다. 빈 칸은 제외합니다. 외부 재생이 허용된 영상만 재생됩니다. 첫 접속 시 음량 25%로 자동재생을 시도합니다. 브라우저가 차단하면 첫 화면 클릭이나 탭, Enter 또는 스페이스 키 입력 때 재생을 다시 시도합니다. 직접 ▶ 버튼을 눌러도 됩니다. 긴 곡명은 갈무리9 8pt로 흐릅니다. 초승달 도트 커버와 이퀄라이저는 재생 상태와 관계없이 같은 자리에 표시됩니다. 유튜브 임베드는 화면에 보이지 않지만 영상 데이터가 로드될 수 있습니다. 브라우저나 유튜브가 숨겨진 플레이어의 재생을 제한할 수 있습니다.
- 첫 방문과 HOME을 누를 때마다 전체 캐릭터 중 최대 3명을 중복 없이 뽑습니다. 사진을 누르면 해당 캐릭터의 상세 화면이 열립니다.
- Story는 가로와 세로 모두 한 면씩 표시합니다. 관리자에서 **Story**를 누르고 글을 고른 뒤 **가로 배너 이미지 선택**에서 JPG, PNG, WebP 파일을 고르세요. 배너는 화면에 맞게 이미지 가장자리가 잘릴 수 있으니 중요한 부분은 가운데 두세요. **기본 이미지로 되돌리기**를 누르면 원래 궁전 그림을 사용합니다. 변경 후 **저장 및 게시**를 누르세요.
- Prompts에서 글과 사진을 편집합니다. 7개부터 좌우 페이지 이동 버튼이 표시됩니다.
- **저장 및 게시**를 누르면 docs/content.json이 main 브랜치에 커밋됩니다. 저장소와 변경 기록이 공개되니 비공개 자료는 넣지 마세요. 다른 탭에서 먼저 저장하면 덮어쓰지 않고 오류를 표시합니다. 이 경우 편집 내용을 별도로 복사한 뒤 새로 연결하세요.
- **홈페이지 확인**으로 확인하세요. 공개 페이지는 최신 GitHub 콘텐츠를 먼저 읽습니다. API 사용 제한이나 지연 시에는 마지막 Pages 배포본을 사용하므로 [배포 완료](https://github.com/roronty/RONTY/actions) 후 새로고침이 필요할 수 있습니다.
- 토큰 없이 수정하려면 [파일 편집 화면](https://roronty.github.io/RONTY/?draft=1)에서 미리보기 및 파일 저장을 누르고 [docs 폴더](https://github.com/roronty/RONTY/upload/main/docs)에 content.json을 올려 교체하세요. 사진은 WebP로 변환해 JSON에 넣으며 전체 크기는 24 MiB로 제한됩니다.

## 코드와 백업

GitHub Pages에서 main 브랜치의 /docs 폴더를 게시합니다. 콘텐츠는 docs/content.json, 화면은 docs/index.html과 CSS, 플레이어는 docs/music.js, 갤러리와 Prompts 목록은 docs/library.js, 편집기는 docs/admin.js에 있습니다. Code → Download ZIP으로 전체 소스를 백업할 수 있습니다.

## 선택 사항 · 로컬 실행

Python 3.9 이상에서 Windows는 Start.bat, macOS와 Linux는 `python3 server.py`로 실행합니다. 자동으로 열리는 관리자 주소는 공유하지 마세요. 로컬 저장은 archive.json에만 반영됩니다. 공개 사이트로 옮기려면 이 파일의 복사본 이름을 content.json으로 바꿔 위의 파일 편집 방법으로 게시합니다. 로컬 서버는 외부에 공개하지 마세요.

Playwright와 Chromium이 설치된 환경에서 `python smoke.py`로 검사합니다. 시스템 Chromium은 CHROMIUM 환경 변수로 경로를 지정합니다. 유튜브 응답은 모의 처리하고 테스트 데이터는 임시 폴더에만 저장합니다.

## 블랙·핑크 버전 관리

공개 대상은 `roronty/RONTY` 한 곳입니다. 이 폴더의 docs/를 main 브랜치의 /docs에 둡니다. 처음 게시하기 전에는 홈과 관리자 링크가 열리지 않을 수 있습니다. GitHub 소유자가 새 토큰을 발급할 때 반드시 이 저장소 하나만 선택하세요. 별도 이름을 사용해도 같은 출처의 브라우저 데이터를 완전히 격리할 수는 없습니다.

- 사이트 열기와 관리자의 GitHub 주소는 docs/github.js와 docs/publish.js, 수동 게시 링크는 docs/app.js에 있습니다.
- 로그인 DB는 ronty-night-house-admin, 로컬 관리자 키는 ronty-night:admin, 곡별 하트는 ronty-night:heart: 접두사를 사용합니다. 창 사이의 게시와 로그아웃 알림은 ronty-night-house와 ronty-night-admin입니다.
- CSS 모눈은 docs/scenery.css 맨 위의 --grid와 --rule을 수정하면 창 안팎이 함께 바뀝니다. PC 17px, 작은 화면 14px가 기본이며 가로와 세로 선은 각 1px입니다.
- docs/index.html의 .wall 아래에 장식이 하나씩 들어 있습니다. 예를 들어 docs/scenery.css의 .wall .moon에서 --x를 74에서 66으로 바꾸면 달이 왼쪽으로 옮겨집니다. --y는 위쪽 기준 위치, --w는 폭의 비율, --r은 10deg와 같은 회전 값, --z는 겹치는 순서입니다. --show:none을 지정하면 해당 장식을 숨깁니다. 세로와 작은 가로 배치 규칙은 파일 아래쪽에 있습니다. docs/night.css에는 창, 상세 화면, 관리자 디자인과 화면별 미세 조정이 있습니다.
- 개별 PNG는 docs/nocturne/에 있습니다. 예를 들어 moon.png만 같은 이름의 투명 PNG로 바꿀 수 있습니다. 노래 커버는 sky, crescent, castle, star를 따로 배치했습니다. 배경의 castle을 유지하고 커버에서만 성을 바꾸려면 index.html의 .keep에 다른 이미지 경로를 쓰세요.
- 픽셀 아트 원본은 tools/pixel-art.mjs입니다. 재생성할 때만 Node.js 22.2 이상이 필요합니다. 프로젝트 폴더에서 `node tools/pixel-art.mjs`를 실행하면 개별 리소스가 다시 생성됩니다. 파일을 직접 바꿨다면 해당 PNG를 별도로 보관하세요. 사이트 실행에는 Node가 필요 없습니다.
- Playwright 및 Chromium이 준비된 상태에서 `python check_layout.py`로 화면 크기와 장식·복사·드래그·페이지 이동을 검사할 수 있습니다. `python smoke.py`는 일시정지, 재생 재시도, 저장·게시와 로그인 상태 등을 임시 데이터로 검사합니다.
