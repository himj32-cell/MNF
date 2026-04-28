
import sys

def check_balance(filename):
    with open(filename, 'r', encoding='utf-8') as f:
        content = f.read()
    
    stack = []
    line = 1
    col = 1
    pairs = {'(': ')', '{': '}', '[': ']'}
    
    for i, char in enumerate(content):
        if char == '\n':
            line += 1
            col = 1
        else:
            col += 1
            
        if char in '({[':
            stack.append((char, line, col))
        elif char in ')}]':
            if not stack:
                print(f"Extra closing {char} at {line}:{col}")
                return
            top_char, top_line, top_col = stack.pop()
            if pairs[top_char] != char:
                print(f"Mismatched {char} at {line}:{col} (expected close for {top_char} from {top_line}:{top_col})")
                return
    
    if stack:
        for char, line, col in stack:
            print(f"Unclosed {char} from {line}:{col}")
    else:
        print("Balanced!")

if __name__ == "__main__":
    check_balance(sys.argv[1])
