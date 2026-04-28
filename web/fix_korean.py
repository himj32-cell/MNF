import re
import os

def fix_onboarding():
    path = r'c:\Users\hello\.gemini\antigravity\scratch\PetTranslator\web\src\Onboarding.jsx'
    with open(path, 'r', encoding='utf-8') as f:
        content = f.read()

    replacements = {
        '?토리?': '스토리지',
        '로그?주기?으??어?니??': '로그를 주기적으로 읽어옵니다',
        '?메??불일??인': '도메인 불일치 확인',
        '(?제 ???메???주?체크)': '(실제 현재 도메인 상주 체크)',
        '?? ?셜 로그?이 ?어 ?는': '이미 소셜 로그인이 되어 있는',
        '로그???계?건너?니??': '로그인 단계를 건너뜁니다',
        '복사?었?니??': '복사되었습니다',
        '?롬?나 ?파리에 붙여?어 주세??': '크롬이나 사파리에 붙여넣어 주세요',
        '복사???패?습?다.': '복사에 실패했습니다.',
        '링크?복사?서 ?? 브라???서 ?도??내?니??': '링크를 복합해서 외부 브라우저에서 시도를 안내합니다',
        '?링??방식? 보안 ?책 ?반?로 ?인?????어 ?거': '링크 방식은 보안 정책 위반으로 확인되어 제거',
        '게스???이?? 보존?기 ?해 \'?결(Link)\'???도?니??': '게스트 아이디를 보존하기 위해 \'연결(Link)\'을 시도합니다',
        '?? 가?된 기존 ?원: ?규 ?결 ???기존 계정?로 로그??': '이미 가입된 기존 회원: 신규 연결 대신 기존 계정으로 로그인',
        '?레?셜 ?으?직접 ?업?로 ?시??': '크리덴셜 등으로 직접 팝업으로 다시',
        '?중???기': '나중에 하기',
        '?음': '다음',
        '?작?기': '시작하기',
        '건너?기': '건너뛰기',
        '로그???이지??동 ?..': '로그인 페이지로 이동 중..',
        '?보????중이?요...': '정보를 저장 중이에요...',
        '취소?고 ?아가?': '취소하고 돌아가기',
        '번??': '번역물',
        '?천': '추천',
        '?식': '간식',
        '몸무??': '몸무게',
        '품종 ?택': '품종 선택',
        '?별': '성별',
        '?이': '나이',
        '???': '저장'
    }

    for old, new in replacements.items():
        content = content.replace(old, new)

    # Some patterns might need regex if they have variation
    # But for now let's try direct replacement.
    
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)

def fix_profile():
    path = r'c:\Users\hello\.gemini\antigravity\scratch\PetTranslator\web\src\Profile.jsx'
    with open(path, 'r', encoding='utf-8') as f:
        content = f.read()
        
    replacements = {
        '?이': '나이',
        '???': '저장',
        '?별': '성별',
        '몸무??': '몸무게',
        '품종 ?택': '품종 선택',
        '?음': '다음',
        '?작?기': '시작하기',
        '??지': '강아지',
        '?양??': '고양이'
    }
    
    for old, new in replacements.items():
        content = content.replace(old, new)
        
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)

if __name__ == "__main__":
    fix_onboarding()
    fix_profile()
    print("Fixed strings in Onboarding.jsx and Profile.jsx")
