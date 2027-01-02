export interface Post {
  title: string;
  slug: string;
  date: string;
  tags: string[];
  excerpt: string;
  content: string;
  readTime: string;
  snippet?: string;
}

export const ALL_TAGS = ["C", "C++", "Python", "Linux", "Networking", "Data Structure", "Operating Systems", "Cryptography", "Projects", "Security"] as const;

export const posts: Post[] = [
  {
    title: "A Password Lock Isn't Real Encryption",
    slug: "xor-cipher-excel-password-intro",
    date: "2026-05-14",
    tags: ["Cryptography", "Python", "Projects", "Security"],
    excerpt: "A lot of organizations still lock down sensitive files with nothing more than an Excel or Word password. In this post, I look at why that falls short of real encryption - and walk through a small project I built to make that gap visible.",
    readTime: "5 min",
    snippet: `# older XOR-based "encryption"
key = 0x0D
ciphertext = bytes(
  b ^ key for b in plaintext
)
# 256 possible keys - breakable
# in milliseconds`,
    content: `Across many industries, sensitive data like employee records, financial documents, personal identifiers often gets shared as Excel or Word files protected only by a simple password. Setting a password and watching the file lock gives the impression that the data is safe, and I initially assumed that was enough to keep it from being read by anyone without the password. However, I realized I didn't actually know what that password does to the file, or how much protection it provides.

So I decided to build an encryption tool from scratch in Python to understand what really happens on the backend.

## What Encryption Actually Is

At its core, encryption is a way to scramble data so that only someone with the right key can read it. It can be thought of as a combination lock:
- The **plaintext** is the message you want to protect.
- The **key** is the combination.
- The **ciphertext** is the locked (scrambled) result.

The strength of encryption depends heavily on how hard it is to guess the combination. Even if the algorithm itself is well designed, a key that is easy to guess makes the whole system easy to break.

## The Problem with Simple Passwords

In modern Office, the password is used to derive an encryption key for the file. Older versions relied on much weaker schemes, some of which were based on XOR. To get a sense of how weak XOR can be, I looked at the simplest case, a <u>single-byte</u> XOR key, where the entire "lock" has only **256 possible combinations**. A computer can try all 256 in milliseconds.

Interestingly, this means the password plays almost no role in protecting the file. Under a scheme like this, an attacker doesn't need the password at all and can simply try every possible key. This matters for my project because it shows that a locked file is only as secure as the scheme behind the lock, not just the password used to set it.

## What I'll be Building

Over the next few weeks, I'll be learning cryptography by building it from the ground up in Python. Instead of jumping straight to modern algorithms like **AES**, I'm starting with XOR, the weakest possible "encryption", so I can see step by step how an insecure design collapses. My guess is that starting from something broken will make it easier to understand why stronger algorithms are designed the way they are.

In the next post, I'll implement XOR encryption from scratch, walk through how it works, and explain why it shouldn't be relied on to protect real sensitive data. I haven't looked closely at how the older Office schemes worked in detail yet, so I may find that some of them hold up better than I expect.

> → **Next up:** [XOR Encryption: A Simple Cipher That Breaks Very Easily](https://n0as-ark.github.io/logbook/blog/xor-cipher-basics)`,
  },
  {title: "XOR Encryption: A Simple Cipher That Breaks Very Easily",
   slug: "xor-cipher-basics",
   date:"2026-05-24",
   tags: ["Cryptography", "Python", "Projects", "Security"],
   excerpt: "Before jumping into modern cryptography, I want to start with XOR - the weakest possible cipher. Not because it is secure, but because it is the clearest way to see how plaintext becomes ciphertext, and how a weak design can fail very quickly.",
   readTime: "8 min",
   snippet: `def xor_encrypt(plaintext: bytes, key: int) -> bytes:
  return bytes(byte ^ key for byte in plaintext)

  xor_decrypt = xor_encrypt

  ciphertext = xor_encrypt(message, 13)
  recovered  = xor_decrypt(ciphertext, 13)`,
   content: `As mentioned in my [previous post](https://n0as-ark.github.io/logbook/blog/xor-cipher-excel-password-intro), a password prompt doesn't automatically mean strong protection. In modern Office, the password is used to derive an encryption key for algorithms like **AES**, but older versions relied on much weaker schemes, some of which were based on XOR. This post covers XOR in particular, including how I implemented it in Python and where it breaks down.
The reason why I'm starting with XOR is not because it is secure, but because it is one of the clearest ways to see how plaintext becomes ciphertext, and how quickly a weak design can fail.

## What is XOR?
XOR stands for *exclusive or*. It is a bitwise operation that compares two bits and returns \`1\` if they are different, and \`0\` if they are the same.
| A | B | A XOR B |
|---|---|---------|
| 0 | 0 | 0 |
| 0 | 1 | 1 |
| 1 | 0 | 1 |
| 1 | 1 | 0 |
For example, 5 and 3 can be written in binary as:
- 5 is **101**
- 3 is **011**
Applying XOR bit by bit gives:
\`\`\`
5 → 101
3 → 011
────────
6 → 110
\`\`\`
The result **110** in binary is 6 in decimal, so 5 XOR 3 = 6.
Interestingly, XOR is reversible. Applying XOR to a value with the same key twice returns the original value, which means the same operation can be used for both encryption and decryption.
\`\`\`python
5 ^ 3  # 6
6 ^ 3  # 5
\`\`\`
This simplicity is what makes XOR easy to understand, but as I found out, it is also what makes it weak.

## Building XOR encryption in Python
The most basic version takes each byte of a message and XORs it with a single-byte key:
\`\`\`python
def xor_encrypt(plaintext: bytes, key: int) -> bytes:
  return bytes(byte ^ key for byte in plaintext)

xor_decrypt = xor_encrypt

message = b"Hello, World!"
key = 13

ciphertext = xor_encrypt(message, key)
recovered = xor_decrypt(ciphertext, key)

print(ciphertext)
print(recovered)
\`\`\`
Since XOR is reversivle, \`xor-decrypt\` is simply the same function as \`xor_encrypt\`.
Here is how each unique character in the message changes with a key of 13:
| Plaintext | H | e | l | o | , | (space) | W | r | d | ! |
|-----------|---|---|---|---|---|---------|---|---|---|---|
| Key | 13 | 13 | 13 | 13 | 13 | 13 | 13 | 13 | 13 | 13 |
| Result | E | h | a | b | ! | - | Z | \\x7f | i | , |
As the output shows, the original message turns into unreadable bytes (b'Ehaab!-Zb\\x7fai,'), and applying the same key again restores \`Hello, World!\`. At a mechanical level, that is encryption.

### Why it falls apart
The problem is the size of the key space. A single byte key only has <u>256 possible values</u>, so an attacker can simply try every possible key and check which output looks like real text:
\`\`\`python
def brute_force(ciphertext: bytes) -> None:
  for key in range(256):
      attempt = xor_decrypt(ciphertext, key)
      try:
          text = attempt.decode("utf-8")
          if " " in text:
              print(f"Key {key}: {text}")
      except UnicodeDecodeError:
          pass
\`\`\`
This version makes a very simple assumption: the original plaintext is a normal English sentence, so the brute force loop treats any decoded output that contains a space as a candidate. When I ran it on the ciphertext above, it printed ten candidates rather than one. A few of them looked like this:

\`\`\`
Key 1: Di\`\`c ,[c~\`h-
Key 12: Idmmn-!Vnsme 
Key 13: Hello, World!
\`\`\`

The correct key was there, but so were several outputs that only passed because they happened to contain a space somewhere. In this case, picking out \`Hello, World!\` by eye was easy, but it shows that the check is only a heuristic, not a general solution. If the plaintext were something else, such as a numeric PIN or a password with letters, numbers, and a small set of symbols, the \`if\` condition inside \`brute_force\` would need to be updated to match that expected format instead.

What matters more than the exact heuristic is that every possible key can be tested in a fraction of a second. This is why I don't think single byte XOR should be relied on for real-world protection. It works as a learning tool, but not as a serious security design.

There is another weakness too. If part of the original plaintext is predictable, such as a file header or a standard phrase, XORing that known part with the ciphertext reveals the key directly. This kind of weakness is one reason real encryption systems need more than a simple reversible operation.

### Why learn it anyway?
Even though XOR is weak on its own, it is not useless. XOR still appears inside modern cryptographic algorithms, but only as one small component within a much larger design that includes strong keys, multiple rounds, and carefully constructed transformations.

This matters for my project because building XOR from scratch makes it easier to see why modern encryption needs things like large key sizes, key derivation, and stronger cipher structure.

In the next post, I'll look at multi-byte XOR with a repeating key. It should be a step up from a single-byte key, but I expect it to still be breakable, and I'll find out how much harder it actually is.
> 🔗 **Code:** The full implementation is available on [GitHub](https://github.com/n0as-ark/XOR-Encryption-In-Python/blob/main/src).
> → **Next up:** [Multi-Byte XOR Encryption: Why a Longer Key Still Breaks](https://n0as-ark.github.io/logbook/blog/multi-byte-xor)`,
  },
  {title: "Pointers and Dynamic Memory in C++: Part 1",
   slug: "pointers-and-dynamic-memory-in-cpp-part1",
   date:"2026-05-30",
   tags: ["C++"],
   excerpt: "Pointers, heap allocation, dynamic arrays, and pointer arithmetic were some of the challenging topics when I learned C++. This post walks through each topic in detail - mostly for my own benefit, but hopefully useful for anyone struggling with them as well.",
   readTime: "10 min",
   snippet: `int* p = new int(42);
if (p) {
  std::cout << *p << '\\n'; // use
  delete p;               // free
  p = nullptr;            // avoid dangling
}`,
   content: `For a lot of people learning C++, pointers are the first concept that really feels "tricky." That reputation is well-earned, but once the mental model clicks, they become one of the most powerful tools in the language. This first part covers what pointers are, how they live in memory, how they interact with the heap allocation, and how dynamic arrays work in practice.
## What is a Pointer?
A pointer is a variable that stores the memory address of another object. Why do we need them? Three main reasons:
- To store a reference to an object, so multiple parts of a program can access the same data without copying it.
- To allocate large amounts of memory on the heap, independent of any function's lifetime.
- To link objects together, which is the foundation of data structures like linked lists and trees.
**Declaring a pointer**
\`\`\`c++
int* ptr;    // preferred by many
int *ptr;    // also valid
int * ptr;   // also valid
\`\`\`
All three mean the same thing. The \`*\` is what makes it a pointer, it declares that \`ptr\` holds an address of an \`int\`, not an \`int\` itself.
In memory, a pointer value behaves like an address. Its size is fixed per platform, typically 8 bytes on a 64 bit system, regardless of what type it points to.
## Making a Pointer point to something
To make a pointer point at a variable, you use the address of operator \`&\`:
\`\`\`c++
int x = 100;
int* ptr;
ptr = &x;    // ptr now holds the address of x
\`\`\`
You can read \`&x\` as asking where in memory \`x\` lives. The answer, a memory address, gets stored in \`ptr\`.
**Dereferencing: getting the value back**
Storing an address is only useful if the program can follow it to the data. Dereferencing does exactly that, using the \`*\` operator:
\`\`\`c++
int x = 100;
int* ptr = &x;
cout << *ptr;    // outputs 100, reads the value at the address ptr holds
*ptr = 20;       // writes 20 to that address, x is now 20
\`\`\`
\`ptr\` is the address, and \`*ptr\` is the value living at that address.
**What if a pointer should not point to anything?**
A pointer may point to a valid object, hold a special null value, or contain an indeterminate value if it is uninitialized. When a pointer is not pointing to anything valid on purpose, it should be set to \`nullptr\`:
\`\`\`c++
int* ptr = nullptr;
\`\`\`
Dereferencing a null pointer is undefined behavior, and in practice it often results in a crash. That is actually helpful, because a hard failure is easier to detect than silent memory corruption.
**Defining multiple pointers on one line**
The \`*\` binds to the variable name, not the type. This trips people up:
\`\`\`c++
int *ptr1, x;       // ptr1 is a pointer, x is a plain int
int *ptr2, *ptr3;    // both are pointers
\`\`\`
## Pointers in Memory
Let's trace what happens in memory with a concrete example. The exact addresses are illustrative, real programs are free to lay things out differently, but the relationships are what matter.
\`\`\`c++
int main() {
    int x;        // imagine this lives at address 1000
    int *px;      // imagine this lives at address 1004
    x = 5;
    px = &x;
    
    cout << x << endl;    // 5, the value of x
    cout << px << endl;   // 1000, the address px holds (where x lives)
    cout << *px << endl;  // 5, dereference: value at address 1000
    cout << &px << endl;  // 1004, the address of px itself
    
    x = 10;        // x is now 10, px still points to x
    *px = 15;      // writes 15 to address 1000, so x is now 15
    
    cout << x << endl;    // 15
    cout << *px << endl;  // 15
    cout << px << endl;   // 1000, px has not moved
}
\`\`\`
The key insight is that \`x\` and \`*px\` refer to the same memory cell. Changing one changes the other, because they are the same thing viewed two different ways.
## Pointers and the Heap, Dynamic Memory Allocation
So far, every variable we have used lives on the stack. That is memory that is automatically managed as functions are called and return. Stack variables vanish when their function ends.

The heap, also called the free store, is different. When you use raw \`new\` and \`delete\`, memory is requested and released explicitly by the programmer.
**Allocating with \`new\`**
\`\`\`c++
int* ptr = new int;          // allocate one int on the heap
int* arr = new int[10];      // allocate an array of 10 ints on the heap
\`\`\`
\`new\` returns a pointer to the allocated memory. The memory itself has no name, and the only way to reach it is through that pointer.
Key properties of heap memory when it's managed manually:
- It persists across function calls, it will not disappear when the current function returns.
- It stays allocated until it is explicitly freed, or the program ends.
- If the last pointer to it is lost without freeing, that memory becomes inaccessible, which is a **memory leak**.
**Deallocating with \`delete\`**
\`\`\`c++
delete ptr;        // free a single object
delete[] arr;      // free an array
ptr = nullptr;     // good practice, reset after deleting
\`\`\`
Rules to remember when using \`new\` and \`delete\`:
- Every \`new\` should have exactly one matching \`delete\`, and every \`new[]\` should have exactly one matching \`delete[]\`.
- Forgetting \`delete\` leads to a memory leak.
- Calling \`delete\` twice on the same non null pointer is undefined behavior.
- Deleting \`nullptr\` is safe and has no effect, so resetting pointers after deletion can help avoid accidental reuse.
## Dynamic Arrays
One practical use of heap allocation is creating arrays whose size is not known until runtime:
\`\`\`c++
int size;
cin >> size;
int* arr = new int[size];        // size determined at runtime

for (int i = 0; i < size; i++) {
    arr[i] = i * 2;
}

delete[] arr;        // freeing arr
arr = nullptr;
\`\`\`
With a heap array, the size can be based on runtime input, not just compile time constants. Once created, that particular array cannot grow on its own. Because it is accessed through a pointer, you can allocate a new larger array, copy the data over, and delete the old one. This is the basic idea behind how resizable arrays are implemented under the hood.
## What Comes Next
This first part focuses on the fundamentals: what pointers are, how they behave on the stack, and how they interact with heap allocation and dynamic arrays. The next part covers \`std::vector\`, pointer arithmetic, and the role of pointers in function interfaces and double pointers.`,
  },
  {title: "Pointers and Dynamic Memory in C++: Part 2",
   slug: "pointers-and-dynamic-memory-in-cpp-part2",
   date:"2026-06-07",
   tags: ["C++"],
   excerpt: "This second part looks at how std::vector builds on raw pointers and dynamic arrays, how pointer arithmetic really works, and how pointers are used in function parameters and double pointers.",
   readTime: "10 min",
   snippet: `vector<int> v;
for (int i = 0; i < 100; i++)
  v.push_back(i * 100);

for (int val : v)
  cout << val << endl;`,
   content: `The first part covered basic pointers, stack and heap memory, and raw dynamic arrays. This second part looks at how \`std::vector\` builds on those ideas, how pointer arithmetic actually works, and how pointers are used in function interfaces and double pointers.
## Vectors, the Standard Library Solution
Manually managing resizable arrays is error prone. The C++ Standard Library provides \`std::vector\`, which handles dynamic storage management automatically:
\`\`\`c++
#include <vector>
using namespace std;

int main() {
    vector<int> v;

    for (int i = 0; i < 100; i++) {
        v.push_back(i * 100);      // appends to the vector, resizes automatically
    }

    for (int i = 0; i < v.size(); i++) {
        cout << v[i] << endl;
    }

    for (int val : v) {
        cout << val << endl;
    }
}
\`\`\`
Vectors provide dynamic resizing, convenient iteration, and automatic cleanup when they go out of scope. In modern C++, \`std::vector\` is usually the default choice over raw dynamic arrays unless a very specific reason exists to do otherwise.
## Pointer Arithmetic
C++ allows arithmetic on pointers to array elements. Adding 1 to a pointer does not add 1 byte; it advances by the size of the type being pointed to:

\`\`\`
Target Address = Base Address + (element size x index)
\`\`\`
For a \`double\` array, which is 8 bytes per element, starting at address 1000:
\`\`\`c++
double* arr = new double[3];        // suppose arr points to address 1000
// arr + 1 would conceptually be 1000 + 8*1 = 1008, the next element
double* x = arr + 1;

cout << x - arr << endl;        // outputs 1, difference in elements, not bytes

delete[] arr;
arr = nullptr;
\`\`\`
Pointer subtraction between two pointers into the same array gives the distance in elements, not bytes. This also explains array indexing. \`arr[i]\` is exactly equivalent to \`*(arr + i)\`, and they compile down to the same thing.
| Expression | Equivalent | Meaning |
|------------|------------|---------|
| arr | &arr[0] | base address |
| arr + 2 | &arr[2] | address of element 2 |
| arr[0] | *arr | first element |
| arr[5] | *(arr+5) | sixth element |
## Pointers and Functions
Pointers unlock the ability to modify variables in the caller, something you cannot do with plain pass by value.
**Pass by value (no effect on original)**
\`\`\`c++
void func1(int n) {
    n = n + 1;      // modifies a local copy, caller sees nothing
}

int main() {
    int n = 5;
    func1(n);
    cout << n << endl;  //still 5
}
\`\`\`
**Pass by reference (modifies original, cleaner syntax)**
\`\`\`c++
void func2(int &n) {
    n = n + 1;      // n is an alias for the caller's variable
}

int main() {
    int n = 5;
    func2(n);
    cout << n << endl;  // 6
}
\`\`\`
**Pass by pointer (modifies original, explicit)**
\`\`\`c++
void func3(int* ptr) {
    *ptr = *ptr + 1;    // dereference to reach the original variable
}

int main() {
    int n = 5;
    func3(&n);          // pass the address of n
    cout << n << endl;  // 6
}
\`\`\`
Both pass by reference and pass by pointer can modify the original object, but they feel different at the call site. References are syntactically cleaner, while pointers make the indirection explicit and can also be null.
Use references when:
- The argument must always exist, and null should not be allowed.
- The binding should not be reseated to refer to a different object.
- Simpler syntax is preferred at the call site.
Use pointers when:
- The argument is optional, and you need to represent no object via \`nullptr\`.
- You may want to reseat the pointer to another object.
## Double Pointers
A pointer can point to another pointer. This is a double pointer, declared with \`**\`:
\`\`\`c++
int n = 5;
int* pt = &n;
int** doublePtr = &ptr;
\`\`\`
If, for example, \`n\` is at address 1000, \`ptr\` is at 1004, and \`doublePtr\` is at 1012:
\`\`\`c++
cout << n << endl;            // 5
cout << &n << endl;           // 1000, address of n
cout << ptr << endl;          // 1000, what ptr holds
cout << &ptr << endl;         // 1004, address of ptr
cout << *ptr << endl;         // 5, dereference ptr
cout << doublePtr << endl;    // 1004, what doublePtr holds
cout << *doublePtr << endl;   // 1000, dereference once to get ptr's value
cout << **doublePtr << endl;  // 5, dereference twice to get n's value
cout << &doublePtr << endl;   // 1012, address of doublePtr
\`\`\`
Double pointers show up when you need to modify a pointer itself from inside a function or when working with 2D dynamic arrays implemented as a pointer to pointer.
## Wrapping Up
Pointers are one of those topics where the definition is simple but the implications are everywhere.
- A pointer holds an address, and dereferencing with \`*\` to get the value.
- The operator \`&\` provides the address of a variable.
- Heap memory allocated with \`new\` lives until it is released with \`delete\`.
- Resetting pointers to \`nullptr\` after deletion can help avoid double delete and dangling pointer bugs.
- Pointer arithmetic moves in units of the pointed to type, not bytes, and is only defined within an array plus one past the end.
- References suit cases where null is not allowed and reseating is not needed; pointers suit cases where optionality or explicit indirection is required.
- In modern C++, prefer \`std::vector\` and other containers over raw dynamic arrays for most use cases.`,
  },
  {title: "Multi-Byte XOR Encryption: Why a Longer Key Still Breaks",
  slug: "multi-byte-xor",
  date: "2026-06-12",
  tags: ["Cryptography", "Python", "Projects", "Security"],
  excerpt: "A longer XOR key looks like a fix, with billions of possibilities instead of just 256. But once that multi-byte key repeats, it leaves patterns in the ciphertext that we can attack. In this post I walk through how multi-byte XOR works, how to guess the key length with Hamming distance, and how to recover the key column by column using simple frequency analysis, showing that key length alone does not make this toy cipher secure.",
  readTime: "10 min",
  snippet: `def xor_encrypt(plaintext: bytes, key: bytes) -> bytes:
    return bytes(
        byte ^ key[i % len(key)]
        for i, byte in enumerate(plaintext)
    )

xor_decrypt = xor_encrypt
ciphertext = xor_encrypt(message, b"SECRET")
recovered  = xor_decrypt(ciphertext, b"SECRET")`,
  content: `After breaking single-byte XOR in my last post, my first instinct was to ask, **"What if the key were just longer?"** One byte gives 256 combinations, while four bytes gives 256⁴ ≈ 4.3 billion. At least against brute force, that felt like a real improvement.

However, it took me a while to understand why that thinking misses the point. The number of possible keys is not what determines security. The structure of the cipher is. Once I saw how repeating a key leaves patterns in the ciphertext, it became clear that multi-byte XOR is still fundamentally broken, just in a less obvious way.

## How it works
Single-byte XOR uses one number as the key for every byte. On the other hand, multi-byte XOR uses a sequence of numbers and repeats it across the message.

For example, with the key \`[3, 7, 1]\`, the first byte is XORed with \`3\`, the second with \`7\`, the third with \`1\`, and then the key starts over: the fourth byte gets \`3\` again, the fifth gets \`7\`.
In the code, this is handled by \`i % len(key)\`. Position 0 maps to key byte 0, position 3 maps to key byte 0 again, and position 4 maps to key byte 1. That one expression is the whole repeating mechanism.
Here is what that looks like when encrypting \`"Hello!"\` with the key \`"KEY"\`. Each character is shown as its ASCII value in hex, so \`H\` is \`0x48\` and \`K\` is \`0x4B\`:
|           | 0 | 1 | 2 | 3 | 4 | 5 |
|-----------|---|---|---|---|---|---|
| Plaintext | H | e | l | l | o | ! |
| Key (repeating) | K | E | Y | K | E | Y |
| Ciphertext | · | ␣ | 5 | ' | * | x |
Positions 0 and 3 were both XORed with \`K\`, positions 1 and 4 with \`E\`, and positions 2 and 5 with \`Y\`. As I found out later in this post, that repetition is exactly the problem.
The implementation is almost identical to the single-byte version. The only real change is that the key is now a \`bytes\` object and \`i % len(key)\` handles the cycling:
\`\`\`python
def xor_encrypt(plaintext: bytes, key: bytes) -> bytes:
    return bytes(
        byte ^ key[i % len(key)]
        for i, byte in enumerate(plaintext)
    )
 
xor_decrypt = xor_encrypt
 
key     = b"SECRET"
message = b"Hello, World! This is a longer message."
 
ciphertext = xor_encrypt(message, key)
recovered  = xor_decrypt(ciphertext, key)
 
print(recovered)  # b'Hello, World! This is a longer message.'
\`\`\`

## Guessing the key length
Before breaking the cipher, the length of the key needs to be known. One way to estimate it is the **Hamming distance** test, where the Hamming distance between two byte sequences is the number of bit positions where they differ. 
The idea relies on a property of XOR. If two ciphertext bytes were encrypted with the same key byte, XORing them cancels the key out and leaves only the XOR of the two original plaintext bytes. Natural language bytes, such as letters, spaces, and punctuation, share a similar structure at the bit level, so XORing two of them tends to flip only a few bits. Bytes from different key positions don't share a key byte, so the key doesn't cancel out, and the result is more random, with more bits flipped on average.

To see this step by step, consider the key \`"CAT"\` (3 bytes). For each candidate key length, the test takes two consecutive chunks of ciphertext and measure their Hamming distance. If the guessed length matches the real one, the key cancels out:
\`\`\`
ciphertext[0] = plaintext[0] ^ C
ciphertext[3] = plaintext[3] ^ C
ciphertext[0] ^ ciphertext[3] = plaintext[0] ^ plaintext[3]   # C cancels out
\`\`\`
If the guess is wrong, say 2, the key bytes at those positions are different and don't cancel:
\`\`\`
ciphertext[0] = plaintext[0] ^ C
ciphertext[2] = plaintext[2] ^ T
ciphertext[0] ^ ciphertext[2] = plaintext[0] ^ plaintext[2] ^ C ^ T   # key stays in
\`\`\`
The leftover \`C ^ T\` makes the result more random, increasing the distance. Averaging this over several chunk pairs and repeating it for every candidate key length should give the smallest average distance at the most likely real key length, without trying a single key.

Here's how this can be done in Python:
\`\`\`python
def hamming_distance(a: bytes, b: bytes) -> int:
    return sum(
        bin(x ^ y)   # XOR the two bytes to find differing bits
        .count("1")  # count how many bits are different
        for x, y in zip(a, b)  # pair up corresponding bytes
    )
 
def guess_key_length(ciphertext: bytes, max_len: int = 40) -> int:
    scores = []
    for klen in range(2, min(max_len +1, len(ciphertext) // 2 + 1)):  # cap at half ciphertext length
        distances = []
        for j in range(min(4, len(ciphertext) // klen - 1)):    # average multiple pairs
          a = ciphertext[j*klen:(j+1)*klen]        # first chunk of guessed key length
          b = ciphertext[(j+1)*klen:(j+2)*klen]    # second chunk right after
          if len(a) == klen and len(b) == klen:    # only use full chunks
                distances.append(hamming_distance(a,b) / klen)
        if distances:
            scores.append((sum(distances) / len(distances), klen))
            
    return min(scores)[1]  # key length with smallest distance is most likely correct
\`\`\`

## Output
Here is the output for a few examples:
\`\`\`python
>>> hamming_distance(b"Hello", b"World")
14
>>> message = b"In cryptography, a cipher is an algorithm for performing encryption or decryption. When we encrypt data with a repeating key, the key cycles through the plaintext. This creates a pattern that can be detected using statistical analysis."
>>> guess_key_length(xor_encrypt(message, b"SECRET"))
6
>>> guess_key_length(xor_encrypt(message, b"CAT"))
6
\`\`\`
As the output shows, the test correctly found the length of \`SECRET\`. However, when I tried the shorter key \`CAT\`, it also returned 6 instead of 3. This happens because the key also lines up with itself at any multiple of its length, so a guess of 6 cancels the key out just like 3 does. The function only compares four pairs of chunks, which means a guess of 3 based on just 12 bytes, and a few pairs that flip more bits than usual, such as a space compared with a letter, were enough to push its score above the socre for 6.

Interestingly, this doesn't stop the attack. As the next section shows, breaking the cipher with a length of 6 recovers \`CATCAT\`, which is just the real key repeated, and it still decrypts the message correctly.

This points to two limitations of the approach. First, the Hamming distance test is a statistical method, so it needs a reasonably long ciphertext to work reliably; the more data it has, the more confident the estimate. Second, as the \`CAT\` example shows, it tends to struggle with short keys (2 to 3 bytes), since multiples of the key length can score as low as, or lower than, the real key length.
For short keys, a simpler approach may work better. If the key is only 1 to 3 bytes long, every possible key can be tried directly and checked for readable text. A 3-byte key has 256³ = 16 million combinations, which is still small enough for a computer to go through.

## Breaking it column by column
Once the key length is known, the attack reduces to the single-byte problem from my last post. If the key is six bytes long, then positions 0, 6, 12, 18, and so on in the ciphertext were all encrypted with the same byte. Pulling those positions out as a column turns it into single-byte XOR again.

The difference from the last post is how each candidate is scored. Instead of checking for a space, the function below uses a simple form of frequency analysis: it counts how many decrypted characters are among the most common in English (\`etaoin shrdlu\`, including the space) and keeps the key byte with the highest count.
\`\`\`python
def break_single_byte(data: bytes) -> int:
    best_score, best_key = -1, 0
    for k in range(256):  # try every possible single-byte key
        decrypted = bytes(b ^ k for b in data)
        score = sum(
            1 for b in decrypted
            if chr(b).lower() in "etaoin shrdlu"  # count common English characters
        )
        if score > best_score:
            best_score, best_key = score, k  # keep the key that produces the most readable text
    return best_key  # most likely key byte
 
def break_repeating_xor(ciphertext: bytes, key_len: int) -> bytes:
    return bytes(
        break_single_byte(ciphertext[i::key_len])  # slice out every nth byte (same key position)
        for i in range(key_len)  # repeat for each key position
    )
\`\`\`
The slice \`ciphertext[i::key_len]\` pulls out exactly the bytes that share a key position. Repeating this for every column recovers the full key:
\`\`\`python
>>> break_repeating_xor(xor_encrypt(message, b"SECRET"), 6)
b'SECRET'
>>> break_repeating_xor(xor_encrypt(message, b"CAT"), 6)
b'CATCAT'
\`\`\`
As the output shows, both keys were recovered, including \`CAT\` as \`CATCAT\` from the length the Hamming distance test guessed.

Note: this scoring assumes the plaintext is English. If the message were in another language, or binary data like an image, counting common English letters wouldn’t pick out the right key byte, and the scoring would need to match that kind of data instead.

## What this taught me
The thing I kept coming back to was that the attack never needed to try every possible key. It only needed the structure of the cipher to leak information, and a repeating key seems to do that no matter how long it is.
That is when it started making sense why real encryption doesn't just use a longer XOR key. AES applies multiple rounds of substitution, permutation, and mixing so that no single output byte has a simple relationship to any single input byte. In other words, there is no column to isolate and no repeating pattern to exploit, which is exactly what made multi-byte XOR breakable.
Building this made the gap between a toy cipher and a real one feel concrete in a way that reading about it didn't, and I suspect it will make the design chocies behind AES easier to follow when I get to them.

> 🔗 **Code:** The full implementation is available on [GitHub](https://github.com/n0as-ark/XOR-Encryption-In-Python/blob/main/src/multi_byte_xor.py).`,
  },
  {title: "Study Notes: Searching Algorithms",
slug: "searching-algorithms",
date: "2026-06-14",
tags: ["C++", "Data Structure"],
excerpt: "Comparing linear search and binary search side by side, including their worst-case running times.",
readTime: "5 min",
snippet:`int linear_search(const std::vector<int>& list, int target) {
    for (int pos = 0; pos < list.size(); pos++) {
        if (list[pos] == target) return pos;    //target found
    }
    return -1;    // no match
}`,
content:`## 1. Linear Search

### Idea

- Items are inspected one at a time, starting from the front of the list
- The search stops at the first match
- The result is the position of that match (counting from 0)
- When the target is absent, the result is -1
- Any list works, sorted or unsorted

### Code

\`\`\`c++
int linear_search(const std::vector<int>& list, int target) {
    int count = list.size();
    for (int pos = 0; pos < count; pos++) {
        if (list[pos] == target) {
            return pos;   // stop at the first match
        }
    }
    return -1;            // no match
}
\`\`\`

### Example

\`\`\`
index    0    1    2    3    4    5    6
value   14    3   27    9    3   31   20
\`\`\`

| Call | Result | Reason |
|---|---|---|
| search for 3 | 1 | first of two matches (indices 1 and 4) |
| search for 27 | 2 | single match |
| search for 50 | -1 | no match anywhere |

### Cost analysis
- Every step inside the loop (one comparison, one possible return) takes a fixed amount of time, written Θ(1)
- The final \`return -1\` is also Θ(1)
- The running time therefore depends almost entirely on how many times the loop body runs:

\`\`\`
T(n) = Θ(number of loop passes)
\`\`\`

| Situation | Loop passes | Growth |
|---|---|---|
| Best case: target is first | 1 | Θ(1) |
| Worst case: target is last or missing | n | Θ(n) |

- The worst case is the one that gets quoted
- Doubling the list size roughly doubles the work

## 2. Binary Search

### Idea

- A list **sorted in ascending order** is required
- The ordering lets one comparison rule out a large part of the list at once
- Repeating that on the remaining half narrows the search quickly

Procedure on a list:

1. The target is compared with the middle item
2. A match ends the search
3. A smaller target means everything at or after the middle is irrelevant, so only the left part stays
4. A larger target means everything at or before the middle is irrelevant, so only the right part stays
5. The comparison then repeats on what remains, and an empty range means the target is absent

### Code

\`\`\`c++
int binary_search(const std::vector<int>& list, int target) {
    int low = 0;                     // left edge of the range still in play
    int high = list.size() - 1;      // right edge of the range still in play
    while (low <= high) {                               
        int mid = low + (high - low) / 2;        // midpoint, rounded down
        if (list[mid] == target) {
            return mid;                    // found
        }
        if (target < list[mid]) {
            high = mid - 1;                // target can only be in the left part
        } else {
            low = mid + 1;                 // target can only be in the right part
        }
    }
    return -1;                             // range became empty, target is absent
}
\`\`\`

- \`low + (high - low) / 2\` gives the same midpoint as \`(low + high) / 2\`, but avoids adding \`low\` and \`high\` directly. That sum could exceed the largest value an \`int\` can hold on a very large vector
- The list must be sorted
- On unsorted data the discarding logic is wrong and results are unreliable

### Example

1. Sorted sample list (11 items), looking for 42:

\`\`\`
index      0   1   2   3   4   5   6   7   8   9  10
step 1     2   6  11  15  19  23  38  42  57  61  74
                               ^                       mid = 5: 42 > 23, keep the right part
step 2                            38  42  57  61  74
                                           ^           mid = 8: 42 < 57, keep the left part
step 3                            38  42
                                   ^                   mid = 6: 42 > 38, keep the right part
step 4                                42
                                       ^               mid = 7: found at index 7
\`\`\`

- Four rounds were enough, even though the list holds eleven items
- A linear scan would have needed eight comparisons to reach the same item

2. Failed lookup, searching for 40 in the same list:

\`\`\`
index      0   1   2   3   4   5   6   7   8   9  10
step 1     2   6  11  15  19  23  38  42  57  61  74
                               ^                       mid = 5: 40 > 23, keep the right part
step 2                            38  42  57  61  74
                                           ^           mid = 8: 40 < 57, keep the left part
step 3                            38  42
                                   ^                   mid = 6: 40 > 38, keep the right part
step 4                                42
                                       ^               mid = 7: 40 < 42, keep the left part
        range is empty -> not present, return -1
\`\`\`

- The path is the same until the range disappears

### Duplicates

- Binary search returns whichever matching index the halving happens to land on
- That index is not necessarily the earliest one

\`\`\`
index    0    1    2    3    4
value    4    9    9    9   12
              ^    ^    ^
        linear search -> 1, binary search -> 2
\`\`\`

- When the first occurrence is required, a small modification is needed (keep searching leftward after a match)
- A linear scan is the other option

### Cost analysis

- Each round throws away about half of the remaining items
- Size of the searched range after each round:

| Round | Items still in range |
|---|---|
| 1 | n |
| 2 | n / 2 |
| 3 | n / 4 |
| 4 | n / 8 |
| ... | ... |
| k | n / 2^(k-1) |

- The process ends once a single item is left, so the final round k satisfies:

\`\`\`
n / 2^(k-1) = 1
n = 2^(k-1)
log2(n) = k - 1
k = 1 + log2(n)
\`\`\`

- The number of rounds is therefore 1 + log2(n)
- Each round costs Θ(1)
- Overall result:

\`\`\`
worst-case time = Θ(log2 n)
\`\`\`

## Key Points to Remember

- Linear search checks items in order, works on any list, and has a worst case of Θ(n)
- Binary search needs sorted input and discards half of the remaining range each round
- The binary search loop runs at most 1 + log2(n) times, so its worst case is Θ(log2 n)
- Both report the position of a match, or -1 when the target is missing
- Linear search returns the first match, while binary search may return any one of several equal matches
`,
  },
  {title: "Study Notes: Sorting Algorithms",
slug: "sorting-algorithms",
date: "2026-06-15",
tags: ["C++", "Data Structure"],
excerpt: "Comparing how selection sort, insertion sort, merge sort and quick sort work and how their best, average, and wrost case running times differ.",
readTime: "9 min",
snippet:`
|    Algorithm   |    Best    |   Average  |    Worst   |
---------------------------------------------------------
| Selection sort |    Θ(n²)   |    Θ(n²)   |    Θ(n²)   |
| Insertion sort |    Θ(n)    |    Θ(n²)   |    Θ(n²)   |
|   Merge sort   | Θ(n log n) | Θ(n log n) | Θ(n log n) |
|   Quick sort   | Θ(n log n) | Θ(n log n) |    Θ(n²)   |`,
content:`## 1. Selection Sort

### Idea

- The list is treated as two parts - a sorted front part (empty at first) and an unsorted remainder
- Each pass scans the whole unsorted remainder to find its smallest value
- That smallest value is swapped into the first slot of the remainder, which grows the sorted front part by one
- Values in the sorted front part are already in their final positions, so later passes never touch them again
- After n - 1 passes the list is fully sorted, since the last item left over must be the largest

### Code

\`\`\`c++
void selection_sort(std::vector<int>& list) {
    int count = list.size();
    for (int front = 0; front < count - 1; front++) {
        int smallest = front;                       // index of the smallest value seen so far
        for (int pos = front + 1; pos < count; pos++) {
            if (list[pos] < list[smallest]) {
                smallest = pos;                     // a new minimum was found
            }
        }
        std::swap(list[front], list[smallest]);   // move it to the start of the unsorted part
    }
}
\`\`\`

### Example

Sample list used for every walkthrough in this post: \`31 12 47 8 25 19 40 3\`

\`|\` marks the end of the sorted front part:

\`\`\`
start    31  12  47   8  25  19  40   3
pass 1    3| 12  47   8  25  19  40  31   smallest = 3, swapped with 31
pass 2    3   8| 47  12  25  19  40  31   smallest = 8, swapped with 12
pass 3    3   8  12| 47  25  19  40  31   smallest = 12, swapped with 47
pass 4    3   8  12  19| 25  47  40  31   smallest = 19, swapped with 47
pass 5    3   8  12  19  25| 47  40  31   smallest = 25, already in place
pass 6    3   8  12  19  25  31| 40  47   smallest = 31, swapped with 47
pass 7    3   8  12  19  25  31  40| 47   smallest = 40, already in place
\`\`\`

### Cost analysis

- Pass 1 compares n - 1 pairs, pass 2 compares n - 2 pairs, and so on down to 1
- Total comparisons: (n - 1) + (n - 2) + ... + 1 = n(n - 1) / 2
- The full scan happens no matter what the input looks like, so the best, average, and worst cases are all **Θ(n²)**
- At most n - 1 swaps are made

## 2. Insertion Sort

### Idea

- The front part of the list is always sorted (at first, just the first item is sorted)
- Each following item moves toward the front of the list until it reaches its correct position among the items before it

### Code

\`\`\`c++
void insertion_sort(std::vector<int>& list) {
    int count = list.size();
    for (int next = 1; next < count; next++) {     // consider the first item in the list already sorted
        int temp = list[next];                     // value being inserted
        int pos = next - 1;                        // last index of the sorted prefix
        while (pos >= 0 && list[pos] > temp) {
            list[pos + 1] = list[pos];             // shift a larger value one slot right
            pos--;
        }
        list[pos + 1] = temp;                      // drop the held value into the gap
    }
}
\`\`\`

### Example

\`|\` marks the end of the sorted front part:

\`\`\`
start    31| 12  47   8  25  19  40   3
step 1   12  31| 47   8  25  19  40   3   insert 12, 1 shift
step 2   12  31  47|  8  25  19  40   3   insert 47, 0 shifts
step 3    8  12  31  47| 25  19  40   3   insert 8, 3 shifts
step 4    8  12  25  31  47| 19  40   3   insert 25, 2 shifts
step 5    8  12  19  25  31  47| 40   3   insert 19, 3 shifts
step 6    8  12  19  25  31  40  47|  3   insert 40, 1 shift
step 7    3   8  12  19  25  31  40  47|   insert 3, 7 shifts
\`\`\`

### Cost analysis

- Each insertion shifts only the values greater than the held item, so the work depends on the input order
- Worst case (list in descending order): insertion k shifts k values, giving 1 + 2 + ... + (n - 1) = n(n - 1) / 2, which is **Θ(n²)**
- Best case (list already ascending): one comparison per item and no shifts, which is **Θ(n)**
- Nearly sorted input therefore runs close to linear time

## 3. Merge Sort

### Idea

- The list is split into two halves
- Each half is sorted by the same procedure, recursively
- The sorted halves are joined into a single sorted list
- A list of 0 or 1 items is already sorted, which stops the recursion
- Merging works because the smallest unmerged value is always at the front of one of the halves

### Code

\`\`\`c++
void merge_halves(std::vector<int>& list, int low, int mid, int high) {
    std::vector<int> combined(high - low + 1);    // temporary storage for the merged range
    int left = low;                               // read position in the left half
    int right = mid + 1;                          // read position in the right half
    int ind = 0;                                  // index of the next empty slot in the combined list

    while (left <= mid && right <= high) {
        if (list[left] <= list[right]) {          // <= keeps equal values in their original order
            combined[ind++] = list[left++];
        } else {
            combined[ind++] = list[right++];
        }
    }
    while (left <= mid) combined[ind++] = list[left++];       // leftovers from the left half
    while (right <= high) combined[ind++] = list[right++];    // leftovers from the right half
    for (int i = 0; i < ind; i++) {
        list[low + i] = combined[i];               // copy the merged result back
    }
}
\`\`\`

\`\`\`c++
void merge_sort(std::vector<int>& list, int low, int high) {
    if (low >= high) return;                    // 0 or 1 items: already sorted
    int mid = low + (high - low) / 2;
    merge_sort(list, low, mid);                 // sort the left half recursively
    merge_sort(list, mid + 1, high);            // sort the right half recursively
    merge_halves(list, low, mid, high);         // combine the sorted halves
}
\`\`\`

### Example

Splitting down to single items, then merging back up:

\`\`\`
split
    [31 12 47 8 25 19 40 3]
  [31 12 47 8]   [25 19 40 3]
 [31 12] [47 8] [25 19] [40 3]
[31][12][47][8][25][19][40][3]

merge
[12 31] [8 47] [19 25] [3 40]
 [8 12 31 47]  [3 19 25 40]
  [3 8 12 19 25 31 40 47]
\`\`\`

### Cost analysis

- Merging two halves with m items in total touches each item once, so it takes Θ(m) time
- The merged result is built in a temporary list of m items before it is copied back, so merging needs Θ(m) extra space
- Recursion levels: level k has 2^k calls, each working on n / 2^k items

\`\`\`
level   calls   items per call   merge work on the level
0       1       n                n
1       2       n/2              2 x n/2 = n
2       4       n/4              4 x n/4 = n
...     ...     ...              ...
k       2^k     n/2^k            2^k x n/2^k = n
last    n       1                nothing to merge
\`\`\`

- Every level does about n units of work in total, and there are 1 + log2(n) levels
- Total time: n x (1 + log2 n) = nlog2(n) + n = **Θ(nlogn)**
- The **input order does not matter**, so the best, average, and worst cases are all Θ(nlogn)
- The largest temporary list is created by the top-level merge and holds n items, so merge sort needs **O(n) extra space**

## 4. Quick Sort

### Idea

- A pivot value is chosen from the range being sorted
- The range is rearranged (partitioned) so that values smaller than the pivot come before it and the remaining values come after it
- After partitioning, the pivot is already in its final position
- The two sides are then sorted the same way, recursively
- A range of 0 or 1 items needs no work
- The heavy work happens before the recursive calls, so no merge step is needed afterwards

### Code

\`\`\`c++
int partition_range(std::vector<int>& list, int low, int high) {
    int mid = low + (high - low) / 2;
    std::swap(list[mid], list[high]);               // park the chosen pivot at the end
    int pivot = list[high];
    int boundary = low;                             // everything before boundary is smaller than pivot
    for (int pos = low; pos < high; pos++) {
        if (list[pos] < pivot) {
            std::swap(list[pos], list[boundary]);   // grow the "smaller" region
            boundary++;
        }
    }
    std::swap(list[boundary], list[high]);          // pivot lands in its final place
    return boundary;
}
\`\`\`

\`\`\`c++
void quick_sort(std::vector<int>& list, int low, int high) {
    if (low >= high) return;                        // 0 or 1 items: already sorted
    int split = partition_range(list, low, high);
    quick_sort(list, low, split - 1);              // values smaller than the pivot
    quick_sort(list, split + 1, high);             // values not smaller than the pivot
}
\`\`\`

### Example

First partition of the sample list:

\`\`\`
before        31 12 47 8 25 19 40 3
              (pivot 8 = middle item, swapped to the end)
pivot parked  31 12 47 3 25 19 40 8
after         3 | 8 | 47 31 25 19 40 12
              ('|' separates smaller values, the pivot, and the rest)
\`\`\`

- The pivot (8) is now in its final position, index 1
- The left side (\`3\`) and the right side (\`47 31 25 19 40 12\`) are sorted by repeating the same steps

### Cost analysis

- Partitioning a range of m items is a single scan, so it takes Θ(m) time
- Balanced splits give about log2(n) levels with Θ(n) work each, so the best and average cases are Θ(nlogn)
- Worst case: the pivot is always the smallest or largest value
  - Each split puts 0 items on one side and the rest on the other side, so the range shrinks by only one item per level: n, n - 1, ... , 1 items
  - The total work is **n + (n - 1) + ... + 1 = Θ(n²)**
- A fixed first-item or last-item pivot hits the worst case on an already sorted list
- Common refinements: a median-of-three pivot (median of the first, middle, and last items), a random pivot, and switching to insertion sort for very small ranges
- Sorting happens in place, and the only extra memory is the recursion stack, about O(logn) on average

## Key Points to Remember

- Selection sort picks the smallest remaining value each pass, and it is Θ(n²) in every case
- Insertion sort grows a sorted prefix, and it ranges from Θ(n) on sorted input to Θ(n²) in the worst case
- Merge sort splits, sorts both halves, and merges, giving Θ(nlogn) time and O(n) extra space
- Quick sort partitions around a pivot, giving Θ(n log n) on average and Θ(n²) in the worst case
- The slower sorts are fine for small lists, while merge sort and quick sort pay off as lists grow

| Algorithm | Best | Average | Worst |
|---|---|---|---|
| Selection sort | Θ(n²) | Θ(n²) | Θ(n²) |
| Insertion sort | Θ(n) | Θ(n²) | Θ(n²) |
| Merge sort | Θ(nlogn) | Θ(nlogn) | Θ(nlogn) |
| Quick sort | Θ(nlogn) | Θ(nlogn) | Θ(n²) |
`,
  },
  {title: "Study Notes: Stacks and Queues",
slug: "stacks-and-queues",
date: "2026-06-22",
tags: ["C++", "Data Structure"],
excerpt: "How stacks and queues work, what they cost on a vector versus a linked list, and how a stack handles bracket matching and postfix expressions.",
readTime: "10 min",
snippet:`template <class T>
class Stack {
    std::vector<T> items;      // back = top
public:
    void push(const T& v){items.push_back(v); }
    void pop(){items.pop_back(); }
    T& top(){return items.back(); }
};`,
content:`## Stack

- A collection where the most recently added item is the first one removed (last in, first out; **LIFO**)
- All access happens at one end, called the **top**
- Core operations:
  - \`push(x)\` adds an item on the top
  - \`pop()\` removes an item from the top
  - \`top()\` reads the top item without removing it
  - \`empty()\` and \`size()\` report its state
- \`pop()\` and \`top()\` on an empty stack are invalid, so the caller checks \`empty()\` first

### Storage choices

- Vector:
  - The back of the vector acts as the top
  - \`push_back\` and \`pop_back\` are fast, with \`push_back\` occasionally copying everything into a larger array
  - Memory stays compact
- Linked list:
  - The head (or tail) acts as the top
  - Every operation touches a single node, so no copying is ever needed
  - Each item carries extra pointer overhead
- Both choices give the same interface, so the rest of a program does not depend on the choice

| Operation | Vector | Linked list |
|---|---|---|
| \`push\` | Θ(1) amortized | Θ(1) |
| \`pop\` | Θ(1) | Θ(1) |
| \`top\` | Θ(1) | Θ(1) |
| \`empty\`, \`size\` | Θ(1) | Θ(1) |

### Amortized cost of \`push\` on a vector (Θ(1) amortized)

- A push usually writes one slot, but when the array is full, it allocates a bigger one and copies every item
- If the capacity doubles each time, copies happen at sizes 1, 2, 4, 8, ... n
- Total copying over n pushes is at most 1 + 2 + 4 + ... + n < 2n
- Spread over n pushes, that is less than 2 extra copies per push, so the average cost is Θ(1)

### Code

\`\`\`c++
template <class T>
class Stack {
    std::vector<T> items;                              // the back of the vector is the top of the stack
public:
    void push(const T& value) { items.push_back(value); }
    void pop() { items.pop_back(); }                   // caller must check empty() first
    T& top() { return items.back(); }                  // caller must check empty() first
    bool empty() const { return items.empty(); }
    int size() const { return static_cast<int>(items.size()); }
    void clear() { items.clear(); }
};
\`\`\`

- Vector storage with the back as the top, so \`top()\` returns \`back()\`
- \`std::vector\` grows by itself, so no capacity handling is needed

## Stack Application

### 1. Bracket matching

- Goal: check that every opening bracket has a closing bracket of the same kind, in the correct nesting order
- Each opening bracket is pushed, and each closing bracket is compared with the popped top
- Unbalanced when:
  - a closing bracket finds an empty stack
  - the popped bracket is of a different kind
  - opening brackets remain after the last character

### Code

\`\`\`c++
bool is_balanced(const std::string& text) {
    Stack<char> opens;                                 // opening brackets still waiting to be closed
    for (char ch : text) {
        if (ch == '(' || ch == '[' || ch == '{') {
            opens.push(ch);                            // remember every opening bracket
        } else if (ch == ')' || ch == ']' || ch == '}') {
            if (opens.empty()) return false;           // a closing bracket with nothing open
            char open = opens.top();
            opens.pop();
            bool matches = (open == '(' && ch == ')') ||
                           (open == '[' && ch == ']') ||
                           (open == '{' && ch == '}');
            if (!matches) return false;                // wrong kind of closing bracket
        }
    }
    return opens.empty();                              // leftover opening brackets mean unbalanced
}
\`\`\`

### 2. Infix to postfix conversion

- Infix puts the operator between its operands (\`a+b\`) and needs precedence rules and parentheses
- Postfix puts it after them (\`ab+\`), which fixes the evaluation order with no parentheses
- Operands keep their order, so only the operators are rearranged, using a stack
- Scan left to right:
  - an operand goes to the output
  - a \`(\` is pushed
  - a \`)\` pops operators to the output until the \`(\`, which is then dropped
  - an operator first pops stacked operators of equal or higher precedence to the output, then is pushed
  - at the end, the remaining stack is popped to the output
- Popping on equal precedence keeps \`8-3-2\` left to right (\`83-2-\`)

### Example

Input \`(9-4)*3+8/2\`

\`\`\`
token | stack  | output
------+--------+----------
  (   | (      |
  9   | (      | 9
  -   | ( -    | 9
  4   | ( -    | 9 4
  )   |        | 9 4 -        flush to the '('
  *   | *      | 9 4 -
  3   | *      | 9 4 - 3
  +   | +      | 9 4 - 3 *    * outranks +, popped first
  8   | +      | 9 4 - 3 * 8
  /   | + /    | 9 4 - 3 * 8  / outranks +, so + stays
  2   | + /    | 9 4 - 3 * 8 2
 end  |        | 9 4 - 3 * 8 2 / +
\`\`\`

Result: \`94-3*82/+\`

### 3. Postfix evaluation

- Scan left to right with a stack of values
  - an operand is pushed
  - an operator pops two values, combines them, and pushes the result
- The first value popped is the right operand and the next is the left, which matters for \`-\` and \`/\`
- One value remains at the end, the answer

### Example

Input \`94-3*82/+\`

\`\`\`
token | stack (bottom -> top)
------+----------------------
  9   | 9
  4   | 9 4
  -   | 5            9 - 4
  3   | 5 3
  *   | 15           5 * 3
  8   | 15 8
  2   | 15 8 2
  /   | 15 4          8 / 2
  +   | 19           15 + 4
\`\`\`

### Cost analysis

- Every character is pushed at most once and popped at most once, with Θ(1) per stack operation
- Bracket matching, infix to postfix conversion and postfix evaluation therefore each run in Θ(n) time for an input of n characters
- Extra space is Θ(n) in the worst case, such as a long run of opening brackets

## Queue

- A collection where the item that has waited longest is the first one removed (first in, first out; **FIFO**)
- Items join at the back and leave from the front
- Core operations:
  - \`enqueue(x)\` adds an item at the back
  - \`dequeue()\` removes an item at the front
  - \`front()\` reads the front item
  - \`empty()\` and \`size()\` report its state
- \`dequeue()\` and \`front()\` on an empty queue are invalid, so the caller checks \`empty()\` first

### Storage choices

- Fixed array or vector, front at index 0:
  - \`enqueue\` is cheap
  - \`dequeue\` shifts every remaining item one slot left, which costs Θ(n)
- Array with a moving front index:
  - \`dequeue\` only advances the index, which is cheap
  - The slots before the front are never reused, so space is wasted as the queue moves forward
  - Reusing them needs wrap-around logic (a circular buffer)
- Linked list:
  - \`enqueue\` adds a node at the tail and \`dequeue\` removes the node at the head
  - Both are Θ(1) with no shifting and no wasted slots
  - This needs a pointer to the tail, which \`std::list\` already provides

| Operation | Vector (front at index 0) | Linked list |
|---|---|---|
| \`enqueue\` | Θ(1) amortized | Θ(1) |
| \`dequeue\` | Θ(n) | Θ(1) |
| \`front\` | Θ(1) | Θ(1) |
| \`empty\`, \`size\` | Θ(1) | Θ(1) |

### Code

\`\`\`c++
template <class T>
class Queue {
    std::list<T> items;                                // the front of the list is the front of the queue
public:
    void enqueue(const T& value) { items.push_back(value); }   // join at the back
    void dequeue() { items.pop_front(); }                      // leave from the front
    T& front() { return items.front(); }
    bool empty() const { return items.empty(); }
    int size() const { return static_cast<int>(items.size()); }
    void clear() { items.clear(); }
};
\`\`\`

- \`std::list\` is a doubly linked list, so both ends are reachable in Θ(1)

### Typical uses

- Processing requests in arrival order, such as print jobs or network packets waiting for a link
- Buffers between a producer and a consumer that run at different speeds

## Key Points

- Stack: last in, first out (LIFO)
- Queue: first in, first out (FIFO)
- Both interfaces are nearly identical, and only the end where items are removed differs
- Stack on a vector or a linked list gives Θ(1) per operation (amortized for the vector)
- Queue on a linked list gives Θ(1) per operation, while a plain vector makes \`dequeue\` Θ(n)
- A stack reverses the order of what it receives, which is what bracket matching, postfix conversion and postfix evaluation rely on
- Each stack-based scan over n characters runs in Θ(n) time

| Structure | Order | Add | Remove | Good storage |
|---|---|---|---|---|
| Stack | LIFO | \`push\` on top | \`pop\` from top | vector or linked list |
| Queue | FIFO | \`enqueue\` at back | \`dequeue\` from front | linked list |
`,
  },
  {title: "Study Notes: Trees and Binary Search Trees",
slug: "trees-and-binary-search-trees",
date: "2026-06-28",
tags: ["Data Structure", "C++"],
excerpt: "How binary search trees store, search and remove items, how the main traversals work, and why a plain BST degrades on sorted input.",
readTime: "8 min",
snippet: `
Node* insert_key(Node* root, int key) {
  if (root == nullptr) return new Node(key);
  if (key < root->key)
    root->left = insert_key(root->left, key);
  else
    root->right = insert_key(root->right, key);
  return root;
}`,
content: `# Trees and Binary Search Trees

## 1. Tree Basics

- A tree stores items in a hierarchy of nodes
- Every node **has exactly one parent**, except the root at the top, which has none
- A node may have any number of children, including none
- The whole tree is reached through **a single pointer to the root**
- Most tree algorithms are naturally recursive as each child is the root of a smaller tree itself

\`\`\`
           root
          /  |  \\
         A   B   C        A, B, C are children of root
        / \\       \\
       D   E       F      D, E, F are leaves (no children)
\`\`\`

### Terminology

- Binary tree: every node has at most two children
- Size: how many nodes the tree holds
- Depth of a node: number of edges from the root down to that node
- Height of a node: number of edges on the longest path from it down to a leaf, and the height of the tree is the height of the root
- Leaf: a node that has nothing below it
- Full node: a node that has used up every child slot allowed
- Subtree: a node together with everything below it

\`\`\`
depth 0:        P          height of the tree = 2
               / \\
depth 1:      Q   R
             /
depth 2:    S              S is a leaf at depth 2
\`\`\`

## 2. Binary Search Tree

- A binary search tree (BST) is a binary tree with an ordering rule at every node:
  - All keys in the left subtree are **smaller** than the node's key
  - All keys in the right subtree are **larger** (or equal, if duplicates are allowed)
- Each comparison discards one whole subtree, which is what makes searching fast
- Suits any items that support a less-than comparison
- Reading the keys in the right order gives a sorted sequence

\`\`\`
            44
          /    \\
        21      63
       /  \\    /  \\
     10   30  57   80
         /
       25
\`\`\`

### Search and insert

- Search: start at the root, go left if the target is smaller, right if larger, stop when it is found or the path runs out
- Insert: follow the same path until an empty spot appears, and attach the new node there
- New keys always become leaves, so no existing node moves

### Code

\`\`\`c++
struct Node {
    int key;
    Node* left = nullptr;                              // subtree with smaller keys
    Node* right = nullptr;                             // subtree with larger or equal keys
    explicit Node(int k) : key(k) {}
};

// Inserts key below root and returns the (possibly new) root of that subtree
Node* insert_key(Node* root, int key) {
    if (root == nullptr) return new Node(key);         // empty spot found: the new node goes here
    if (key < root->key) root->left = insert_key(root->left, key);
    else root->right = insert_key(root->right, key);   // equal keys are sent right
    return root;
}

// Walks down one path, so the cost is the height of the tree
bool contains(const Node* root, int key) {
    while (root != nullptr && root->key != key) {
        root = (key < root->key) ? root->left : root->right;   // discard one whole subtree per step
    }
    return root != nullptr;
}
\`\`\`

- Equal keys are sent right, so duplicates stay allowed
- \`insert_key\` returns the subtree root so that the caller can re-attach the child pointer, which also handles the empty-tree case

### Cost analysis

- Search and insert follow one root-to-leaf path, so they take Θ(h) time for a tree of height h
- Balanced shape: h is about log2(n), so the cost is Θ(log n)
- Worst shape: h reaches n - 1, so the cost is Θ(n)

## 3. Tree Traversals

- A traversal visits every node exactly once, and the orders differ in when the node itself is handled relative to its subtrees
- Inorder: left subtree -> node -> right subtree (sorted order for a BST)
- Preorder: node -> left subtree -> right subtree (a parent always appears before its children, useful for copying a tree)
- Postorder: left subtree -> right subtree -> node (children always appear before their parent, useful for deleting a tree)
- Level order: depth by depth, top to bottom and left to right (breadth-first)
- The first three use recursion, and level order uses a queue of nodes that are waiting to be visited

### Example

\`\`\`
            44
          /    \\
        21      63
       /  \\    /  \\
     10   30  57   80
         /
       25
\`\`\`

\`\`\`
inorder     : 10 21 25 30 44 57 63 80
preorder    : 44 21 10 30 25 63 57 80
postorder   : 10 25 30 21 57 80 63 44
level order : 44 21 63 10 30 57 80 25
\`\`\`

Level order queue (front on the left), tree above

\`\`\`
visit | queue after adding its children
------+--------------------------------
 44   | 21 63
 21   | 63 10 30
 63   | 10 30 57 80
 10   | 30 57 80
 30   | 57 80 25
 57   | 80 25
 80   | 25
 25   |
\`\`\`

### Code

\`\`\`c++
void inorder(const Node* n, std::vector<int>& out) {
    if (n == nullptr) return;
    inorder(n->left, out);                             // everything smaller first
    out.push_back(n->key);                             // then this node
    inorder(n->right, out);                            // then everything larger
}

void preorder(const Node* n, std::vector<int>& out) {
    if (n == nullptr) return;
    out.push_back(n->key);                             // node before its subtrees
    preorder(n->left, out);
    preorder(n->right, out);
}

void postorder(const Node* n, std::vector<int>& out) {
    if (n == nullptr) return;
    postorder(n->left, out);
    postorder(n->right, out);
    out.push_back(n->key);                             // node after its subtrees
}

// Visits nodes depth by depth, using a queue of nodes that are waiting their turn
void level_order(const Node* root, std::vector<int>& out) {
    if (root == nullptr) return;
    std::queue<const Node*> waiting;
    waiting.push(root);
    while (!waiting.empty()) {
        const Node* n = waiting.front();
        waiting.pop();
        out.push_back(n->key);
        if (n->left) waiting.push(n->left);            // children join the back of the line
        if (n->right) waiting.push(n->right);
    }
}
\`\`\`

### Cost analysis

- Each node is visited once, so every traversal takes Θ(n) time
- Recursive orders use stack space proportional to the height, Θ(h)
- Level order stores up to one full level of nodes in the queue, which is Θ(n) in the widest case

## 4. Removal

- Removal must keep the ordering rule intact, and the right action depends on how many children the node has
- No children: the node is detached from its parent (an empty tree results if it was the root)
- One child: the child takes the removed node's place
- Two children: the node's key is replaced by a neighbour in sorted order, and that neighbour's node is removed instead
  - Successor: the smallest key of the right subtree
  - Predecessor: the largest key of the left subtree
- A successor has no left child (a predecessor has no right child), so the second removal is always one of the easy cases

### Example

\`\`\`
            44
          /    \\
        21      63
       /  \\    /  \\
     10   30  57   80
         /
       25
\`\`\`

\`\`\`
remove 10 (no children)       remove 30 (one child, 25)

      21                            21
     /  \\                          /  \\
   (x)   30                      10    25
        /
      25

remove 44 (two children): successor = smallest of right subtree = 57

      44                            57
     /  \\                          /  \\
   21    63           -->        21    63      (21 keeps its subtree)
        /  \\                           \\
      57    80                          80
\`\`\`

### Code

\`\`\`c++
// Removes one node holding key and returns the new root of that subtree
Node* remove_key(Node* root, int key) {
    if (root == nullptr) return nullptr;               // key not present
    if (key < root->key) {
        root->left = remove_key(root->left, key);
    } else if (key > root->key) {
        root->right = remove_key(root->right, key);
    } else if (root->left == nullptr) {                // no left child: the right subtree (maybe empty) takes over
        Node* rest = root->right;
        delete root;
        return rest;
    } else if (root->right == nullptr) {               // only a left child: it takes over
        Node* rest = root->left;
        delete root;
        return rest;
    } else {                                           // two children: borrow the next larger key
        Node* next = root->right;
        while (next->left != nullptr) next = next->left;   // smallest key of the right subtree
        root->key = next->key;
        root->right = remove_key(root->right, next->key);  // that node has no left child, so this is an easy case
    }
    return root;
}
\`\`\`

### Cost analysis

- The search for the node plus the successor search together follow at most two paths down the tree, so the cost is Θ(h)

## 5. When a BST Fails

- Search, insert and removal cost Θ(h), which is Θ(log n) only while the tree stays reasonably balanced
- Keys arriving already sorted always go to the same side, so every node gets just one child
- The tree turns into a linked list of height n - 1, and every operation costs Θ(n)

\`\`\`
insert 5, 10, 15, 20, 25 in order

5
 \\
  10
    \\
     15
       \\
        20
          \\
           25        height 4 = n - 1
\`\`\`

- For instance, 1000 sorted keys give a plain BST of height 999
- Fix: a balanced BST repairs its shape while items are added and removed, so the height stays Θ(log n)
- Two common designs are AVL trees and red-black trees

## Key Points

- A tree is a hierarchy with one root, and each node has one parent and any number of children
- A BST keeps smaller keys on the left and larger keys on the right, giving Θ(h) search, insert and remove
- Inorder traversal of a BST yields sorted order, and level order needs a queue
- Removal has three cases (no child, one child, two children), and the two-children case swaps in the successor or predecessor
- Sorted input degrades a plain BST into a list with Θ(n) operations

| Operation | Balanced shape | Worst shape |
|---|---|---|
| Search, insert, remove | Θ(log n) | Θ(n) |
| Any traversal | Θ(n) | Θ(n) |
`,
  },
  {title: "Study Notes: Balanced Binary Search Trees",
slug: "balanced-binary-search-trees",
date: "2026-06-28",
tags: ["Data Structure", "Algorithms", "C++"],
excerpt: "How AVL and red-black trees keep a binary search tree balanced, using rotations and color rules.",
readTime: "7 min",
snippet: `AvlNode* rotate_right(AvlNode* top) {
  AvlNode* pivot = top->left;
  top->left = pivot->right;
  pivot->right = top;
  refresh(top);
  refresh(pivot);
  return pivot;
}`,
content: `# Balanced Binary Search Trees

## Why Balancing Is Needed

- A plain BST gives Θ(log n) operations only while its height stays close to log2(n) (i.e., balanced)
- Sorted input sends every key to the same side, producing a list of height n - 1 with Θ(n) operations
- A balanced BST does extra work whenever keys are added or removed, so the height stays Θ(log n) for any input order
- Two common designs:
  - AVL tree: stores subtree heights and bounds their difference
  - Red-black tree: colors nodes and enforces color rules
- Both repair the shape with rotations, which reshape a small part of the tree while keeping the key order intact

## AVL Tree

- A self-balancing BST in which every node stores the height of its own subtree
- Balance rule: at every node, the **two subtree heights differ by at most 1**
- An insertion can break the rule only along the path it travelled, so each node on that path is checked on the way back up
- A violated node is repaired with a rotation, which changes the shape locally while keeping the BST ordering

\`\`\`
valid (heights differ by <= 1)        invalid (difference of 2)

        40  h=1                              40  h=2
       /   \\                               /
     20     60                            20  h=1
    h=0     h=0                           /
                                        10  h=0
\`\`\`

### Rotations

- Single rotation: used when the extra height sits on the outside (left-left or right-right)
  - Right rotation: the left child moves up, and the old top becomes its right child
  - Left rotation is the mirror image
  - The middle subtree changes sides, and that is the only subtree that moves
- Double rotation: used when the extra height sits on the inside (left-right or right-left)
  - A first rotation at the child straightens the zigzag into an outside case
  - A second rotation at the top then fixes the imbalance

\`\`\`
single (right-right, left rotation)           shape of a rotation

12                 24                          top                pivot
  \\               /  \\                        /   \\               /    \\
   24     -->   12    36                  pivot    c    -->     a      top
     \\                                    /   \\                        /   \\
      36                                  a     b                      b     c
                                                  (b changes sides)

double (left-right)

    36              36                24
   /               /                 /  \\
 12        -->   24        -->     12    36
   \\            /
    24         12
  zigzag    left rotation       right rotation
            at 12               at 36
\`\`\`

### Code

\`\`\`c++
struct AvlNode {
    int key;
    int height = 0;                                    // height of the subtree rooted here (a leaf is 0)
    AvlNode* left = nullptr;
    AvlNode* right = nullptr;
    explicit AvlNode(int k) : key(k) {}
};

int ht(const AvlNode* n) { return n ? n->height : -1; }   // an empty subtree has height -1

void refresh(AvlNode* n) { n->height = 1 + std::max(ht(n->left), ht(n->right)); }

// The left child becomes the top, and the old top becomes its right child
AvlNode* rotate_right(AvlNode* top) {
    AvlNode* pivot = top->left;
    top->left = pivot->right;                          // the middle subtree changes sides
    pivot->right = top;
    refresh(top);                                      // lower node first, then the new top
    refresh(pivot);
    return pivot;
}

// Mirror image of rotate_right
AvlNode* rotate_left(AvlNode* top) {
    AvlNode* pivot = top->right;
    top->right = pivot->left;
    pivot->left = top;
    refresh(top);
    refresh(pivot);
    return pivot;
}
\`\`\`

\`\`\`c++
// Restores the "heights differ by at most 1" rule at n and returns the new top of the subtree
AvlNode* rebalance(AvlNode* n) {
    refresh(n);
    int lean = ht(n->left) - ht(n->right);             // positive: left side is taller
    if (lean > 1) {
        if (ht(n->left->left) < ht(n->left->right)) {  // zigzag shape: straighten it first
            n->left = rotate_left(n->left);
        }
        return rotate_right(n);
    }
    if (lean < -1) {
        if (ht(n->right->right) < ht(n->right->left)) {
            n->right = rotate_right(n->right);
        }
        return rotate_left(n);
    }
    return n;                                          // already balanced
}

AvlNode* avl_insert(AvlNode* n, int key) {
    if (n == nullptr) return new AvlNode(key);
    if (key < n->key) n->left = avl_insert(n->left, key);
    else n->right = avl_insert(n->right, key);
    return rebalance(n);                               // fix every node on the way back up
}
\`\`\`

- Heights are stored with an empty subtree as -1 and a leaf as 0
- Keys are assumed distinct, because rotations can move an equal key to the other side
- A positive \`lean\` means the left side is taller, so the left child is examined to choose a single or a double rotation
- Removal reuses \`rebalance\` on the way back up in the same way

### Example

Inserting keys in sorted order stays balanced

\`\`\`
insert 1..7 in order, a plain BST would reach height 6

after rotations:
            4
         /     \\
       2         6
      / \\       / \\
     1   3     5   7          height 2
\`\`\`

### Cost analysis

- The balance rule keeps the height at Θ(log n)
- Search is the same as in a BST, Θ(log n)
- Insertion adds the work of recomputing heights and at most one single or double rotation, so it stays Θ(log n)
- For instance, 1000 sorted keys give an AVL tree of height 9, compared with 999 for the plain BST
- Extra space is one height value per node

## Red-Black Tree

- A self-balancing BST in which every node carries a color, either red or black
- Balance comes from color rules instead of stored heights
- The four rules:
  - Each node carries one of two colors, red or black
  - **The root is black**
  - **A red node never has a red child**
  - Every path from the root down to an empty child passes through **an equal count of black nodes**
- The last two rules together prevent any path from being more than about twice as long as another, so the height stays Θ(log n)

\`\`\`
          20(B)
         /     \\
      10(B)    30(B)
      /        /
   5(R)     25(R)

every root-to-empty path holds 2 black nodes, and no red node has a red child
\`\`\`

### Insertion

- **A new node is always colored red**, because that keeps rule 4 intact
- Parent is black: nothing else to do
- Parent is red (two reds in a row), and the uncle (parent's sibling) is black, where an empty child counts as black:
  - Straight line (new node, parent and grandparent lean the same way): single rotation at the grandparent
  - Zigzag (new node is on the inside): double rotation at the grandparent
  - After the rotation the node on top becomes black and its two children red
- Parent red and uncle red does not occur if the tree is fixed on the way down:
  - While searching for the insertion spot, any black node whose children are both red is recolored: it turns red and both children turn black
  - If that recolored node's parent is red, a rotation follows
  - The root is turned back to black if needed

### Example

Single rotation (straight line): insert 10, 20, 30

\`\`\`
10(B)                  20(B)
   \\                  /     \\
   20(R)     -->   10(R)    30(R)
      \\
      30(R)
red-red, uncle empty (black)   rotation at 10, then recolor
\`\`\`

Double rotation (zigzag), step by step: insert 10, 30, 20

\`\`\`
0) 20 is inserted as a red node, and it sits on the inside of the zigzag

   10(B)           10 = grandparent (GP)
      \\            30 = parent (P), red
      30(R)        20 = new node (N), red
      /            red-red with an empty (black) uncle, so a rotation is needed
    20(R)

1) first rotation: right rotation at P (30), N moves above its parent

   10(B)
      \\
      20(R)
         \\
         30(R)     now a straight line

2) second rotation: left rotation at GP (10), N moves above the grandparent

       20(R)
      /     \\
    10(B)   30(R)

3) recolor: the top node turns black and its two children turn red

       20(B)
      /     \\
    10(R)   30(R)
\`\`\`

The same steps with subtrees (a to e stand for subtrees, possibly empty)

\`\`\`
start: N is red, it is the inside child of red P, and uncle U is black

            GP(B)
           /     \\
        P(R)      U(B)
       /    \\     /  \\
      a    N(R)  d    e
           /  \\
          b    c

1) left rotation at P: N moves up, P becomes N's left child, and b changes sides

            GP(B)
           /     \\
        N(R)      U(B)
       /    \\     /  \\
    P(R)     c   d    e
    /  \\
   a    b

2) right rotation at GP: N moves up, GP becomes N's right child, and c changes sides

            N(R)
          /      \\
       P(R)      GP(B)
       /  \\      /    \\
      a    b    c     U(B)
                      /  \\
                     d    e

3) recolor: N turns black, P and GP turn red

            N(B)
          /      \\
       P(R)      GP(R)
       /  \\      /    \\
      a    b    c     U(B)
                      /  \\
                     d    e
\`\`\`

Color flip on the way down: insert 5 into the single rotation result above

\`\`\`
1) before inserting 5      2) flip colors at 20       3) root turned black,
                              (black, two red kids)         5 added below 10

      20(B)                      20(R)                       20(B)
     /     \\                    /     \\                     /     \\
  10(R)   30(R)              10(B)   30(B)               10(B)   30(B)
                                                         /
                                                       5(R)
\`\`\`

### Cost analysis

- Height stays Θ(log n), so search, insertion and removal take Θ(log n) time
- Insertion needs at most a few rotations plus recoloring
- Extra space is one color bit per node

## Key Points

- Balanced BSTs keep the height at Θ(log n), so search, insert and remove stay Θ(log n) for any input order
- AVL trees store heights and rebalance with single and double rotations so subtree heights differ by at most 1
- Red-black trees use colors and four rules, and fix violations with recoloring and rotations
- A rotation changes the local shape only, and the key order stays valid

| Structure | Balance rule | Repair | Height |
|---|---|---|---|
| Plain BST | none | none | Θ(log n) to Θ(n) |
| AVL tree | subtree heights differ by at most 1 | single or double rotation | Θ(log n) |
| Red-black tree | four color rules | recoloring and rotation | Θ(log n) |
`,
  },
  {
    title: "Study Notes: Hash Tables",
    slug: "hash-tables",
    date: "2026-06-29",
    tags: ["Data Structure"],
    excerpt: "How hash tables find items in constant time, how keys are turned into slot numbers, and how collisions are handled with probing or chaining.",
    readTime: "9 min",
    snippet: `home slots:  A->3  B->3  C->4  D->3

insert A:  . . . A . . . .
insert B:  . . . A B . . .
insert C:  . . . A B C . .
insert D:  . . . A B C D .
           0 1 2 3 4 5 6 7`,
    content: `# Hash Tables

## How a Hash Table Works

- A hash table stores items in an array and computes each item's position from its key
- A hash function turns the key into an array index, so insert, find and remove go straight to one slot instead of searching
- Average cost of insert, find and remove is **Θ(1)**
- Requirements for the hash function:
  - **Repeatable**: the same key always gives the same index
  - **Constant time**: cheap to compute (for keys of bounded size, since reading a long string takes time proportional to its length)
  - **Limited to the array size**: the result must be a valid slot number
  - **Equal keys give equal hashes**, while different keys may still share one
- Cost: Θ(1) for the hash plus Θ(1) for the array access gives Θ(1) overall, provided collisions stay rare
- Many keys landing on the same slot degrade the cost, up to Θ(n) in the worst case

\`\`\`
keys                          table (6 slots)

"plum"  --- h = 0 ---->     0 | plum |
"fig"   --- h = 2 ---->     1 |      |
"kiwi"  --- h = 5 ---->     2 | fig  |
                            3 |      |
                            4 |      |
                            5 | kiwi |

Is "plum" in the table?  h("plum") = 0, so only slot 0 is checked
Is "lime" in the table?  h("lime") = 3, slot 3 is empty, so no
\`\`\`

## Hash Functions

- The mapping from key to index happens in two steps:
  - **Coding**: change the key's type into an integer
  - **Compression**: map that integer onto a valid index, 0 to N - 1

### Coding

- **Integer casting**: the leading 8 bytes of the key's memory are read as an integer
  - Everything after those 8 bytes is ignored
  - Keys that share their first 8 bytes, such as \`"report-2024-a"\` and \`"report-2024-b"\`, get the same code
- **Component sum**: the key is split into its parts (bytes, characters) and the parts are added
  - The order of the parts is lost, so **anagrams always collide**
- **Polynomial accumulation**: the part at position i is multiplied by base^i before adding, with a base of at least 2
  - Position now matters, so anagrams get different codes
- Own classes provide a function that turns their data into an integer
  - The rule: equal objects must produce equal hashes
  - In C++ this is done by specializing \`std::hash\` for the class
  - Mutable keys are risky, because changing a key after insertion changes its hash and the entry can no longer be found

\`\`\`
characters: s=115  t=116  o=111  p=112

component sum          stop = pots = tops = spot = 454      (all collide)

polynomial, base 3     code = c0 + c1*3 + c2*9 + c3*27
  stop : 115 + 116*3 + 111*9 + 112*27 = 4486
  pots : 112 + 111*3 + 116*9 + 115*27 = 4594
  tops : 116 + 111*3 + 112*9 + 115*27 = 4562
  spot : 115 + 112*3 + 111*9 + 116*27 = 4582      (all different)
\`\`\`

### Compression

- A 64-bit code allows about 1.8 x 10^19 values, far too many for an array, so codes must be squeezed into N slots
- Aim: uniform spread, so keys do not cluster in one region of the table
- Division method: **index = code mod N**
  - Spreads random codes well
  - Biased codes cause many collisions
- Multiply-add-and-divide (MAD) method: **index = ((a x code + b) mod p) mod N**
  - p is a prime above the largest possible code
  - a is a random value in [1, p - 1] and b is a random value in [0, p - 1]
  - The random multiplier and offset break up regular patterns in the codes

\`\`\`
N = 10 slots, codes 10, 20, 30, ..., 90 (all multiples of 10)

code | division (mod 10) | MAD, p=101, a=7, b=3
-----+-------------------+--------------------
 10  |        0          |        3
 20  |        0          |        2
 30  |        0          |        1
 40  |        0          |        1
 50  |        0          |        0
 60  |        0          |        9
 70  |        0          |        9
 80  |        0          |        8
 90  |        0          |        7

division sends all nine codes to slot 0, MAD spreads them over slots 0 to 9
\`\`\`

## Collision Resolution

- A collision means **two keys with different values land on the same slot**
- Collisions cannot be avoided in general, because there are more possible keys than slots
- Load factor = items / slots, and it drives how often collisions happen
- Two families of fixes:
  - Open addressing (probing): the colliding key is placed in another free slot of the same array
  - Separate chaining: each slot holds a list, and colliding keys share it

### Linear Probing

- On a collision at slot i, the slots after it are tried in turn (i + 1, then i + 2, and so on) until a free one appears
- Search follows the same path: start at the home slot and continue until the key or an empty slot is reached
- Occupied slots next to each other form long runs (primary clustering), and any key hashing into a run has to walk to its end
- Removal cannot simply empty a slot, because that would cut the path of keys stored after it
  - Fix: leave a deleted marker that searches skip over and insertions may reuse

\`\`\`
8 slots, keys with their home slot:  A->3  B->3  C->4  D->3

insert A: home 3 is free                    . . . A . . . .
insert B: 3 taken, try 4                    . . . A B . . .
insert C: 4 taken, try 5                    . . . A B C . .
insert D: 3, 4, 5 taken, try 6              . . . A B C D .
                                            0 1 2 3 4 5 6 7

search E (home 3): probes 3, 4, 5, 6, then 7 is empty, so E is absent

remove B: slot 4 gets a deleted marker x    . . . A x C D .
find C (home 4): slot 4 is x, skip it, slot 5 holds C, found
if slot 4 had been emptied instead, the search for C would stop at 4 and wrongly report "absent"
\`\`\`

### Quadratic Probing

- On a collision at slot i, the slots at squared distances from it are tried (i + 1^2, then i + 2^2, and so on)
- Jumping further each time breaks up the runs of linear probing
- Keys with the same home slot still follow the identical path (secondary clustering)
- Searching and removal work as in linear probing, including the deleted markers
- The table size should be chosen with care (for example a prime kept at most half full), so that the sequence keeps reaching free slots

\`\`\`
same keys:  A->3  B->3  C->4  D->3

insert A: home 3                            . . . A . . . .
insert B: 3 taken, 3+1 = 4                  . . . A B . . .
insert C: 4 taken, 4+1 = 5                  . . . A B C . .
insert D: 3 taken, 3+1 = 4 taken, 3+4 = 7   . . . A B C . D
                                            0 1 2 3 4 5 6 7
\`\`\`

### Separate Chaining

- Every slot stores a list, and a key goes to the end of the list at its home slot
- Search hashes to the slot, then scans that one list
- Removal just deletes a node, so no markers are needed
- A list can grow long if many keys collide, which pushes the cost toward Θ(n)
- Performance depends on a low load factor, so the table is rehashed into a larger array when the load factor passes a limit or a chain becomes long
  - Rehashing recomputes the home slot of every item for the new size

\`\`\`
5 slots, keys with their home slot:  A->2  B->2  C->4  D->2  E->0

0 | E
1 |
2 | A -> B -> D          three keys share slot 2
3 |
4 | C

search D: hash to slot 2, walk A, B, D     (3 comparisons)
load factor = 5 items / 5 slots = 1.0
\`\`\`

### Cost analysis

- Under a low load factor the expected chain or probe length is a small constant, so insert, find and remove take Θ(1) on average
- Worst case, all keys collide and every operation takes Θ(n)

| Method | Collision rule | Removal | Weakness |
|---|---|---|---|
| Linear probing | try i + 1, i + 2, ... | deleted marker | primary clustering |
| Quadratic probing | try i + 1^2, i + 2^2, ... | deleted marker | secondary clustering |
| Separate chaining | append to the list at slot i | delete the list node | long chains at high load factor |

## Python Dictionary

- Python's \`dict\` is a hash table
- Each used slot stores the key, its value and the key's hash
- Collisions are resolved by open addressing, following a scrambled sequence of slots that depends on all bits of the hash, which avoids the long runs of plain linear probing
- A slot is in one of three states:
  - Never used (empty)
  - In use
  - Deleted, a marker that searches pass over and that is cleaned up when the table is rebuilt
- Only immutable types such as numbers, strings and tuples can serve as keys, because the key's hash decides its slot and a changed key would be looked up in the wrong place
- A class can be used as a key if it defines \`__hash__\` consistently with equality

## Other Uses of Hashing

### Password Storage

- A one-way hash cannot be reversed, so nothing about the original password can be read back from it
- Passwords should never be stored as text, yet a system still has to check them
- Method:
  - At account creation, only a digest of the password is stored
  - At login, the typed password is hashed and compared with that stored value
- Weaknesses of a plain hash:
  - A weak hash function can produce collisions
  - Short or predictable passwords can be guessed by trying every candidate
  - Rainbow tables (precomputed lookup tables of hashes) give an attacker a shortcut
- Better method:
  - A long random salt is added to each password, and the salt is stored next to the hash
  - A strong hash such as **SHA-256** is used, which is deliberately costly to compute
  - Dedicated slow password hashes (bcrypt, Argon2) exist for this job
- Table hash functions such as \`std::hash\` are built for speed and are not secure

\`\`\`
sign-up :  password + salt --> hash --> store (salt, hash)

login   :  typed password + stored salt --> hash --> equal to stored hash?
                                                     yes: access granted
\`\`\`

### File Confirmation

- A file's hash is published together with the file
- After downloading, the user hashes the received file, and a matching value means the file was not modified in transit

## Key Points

- A hash table maps a key to an array slot with a hash function, giving Θ(1) average insert, find and remove
- A good hash gives repeatable results in constant time within the table size, and equal keys must give equal hashes
- Coding turns a key into an integer (integer casting, component sum, polynomial accumulation), and compression maps it onto the slots (division, MAD)
- Collisions are unavoidable and are handled by probing (linear, quadratic) or by separate chaining
- Probing needs deleted markers for removal, and chaining needs a low load factor with rehashing
- Worst-case cost is Θ(n) when many keys collide
- Python dictionaries are hash tables, which is why only immutable keys are allowed
- Cryptographic hashes protect passwords (with a salt) and confirm file integrity

| Part | Options | Purpose |
|---|---|---|
| Coding | integer casting, component sum, polynomial | key to integer |
| Compression | division, MAD | integer to slot |
| Collision handling | linear probing, quadratic probing, separate chaining | two keys, one slot |
`,
  },
  {title: "Study Notes: Introduction to Computer Networking",
  slug: "introduction-to-computer-networking",
  date: "2026-09-01",
  tags: ["Networking"],
  excerpt: "Core fundamentals of computer networking: Internet structure, protocols, packet switching, delay, and the OSI/TCP-IP models.",
  readTime: "7 min",
  snippet: "7  Application   HTTP, DNS\n6  Presentation\n5  Session\n4  Transport     TCP, UDP\n3  Network       IPv4, IPv6\n2  Data-Link     Ethernet\n1  Physical      Fiber, Wi-Fi",
  content: `## 1. What the Internet Is
 
The Internet is a worldwide collection of smaller networks that have been linked into one system.
Billions of devices take part in it, and every exchange of data relies on the following key components: 
- **Hosts**: the devices at either end of a conversation, sending or receiving data
- **Applications**: the programs that create or consume the data
- **Protocols**: the agreed rules that make communication understandable
- **Switching and routing**: the mechcanisms that move data from one place to another
- **Links**: the physical/wireless medium that carries the signals

Open standards, including published protocol specifications and documents are called **Request for Comments (RFCs)**, are what let equipment from different vendors working together. A programmer building an app doesn't need to understand cables or routing tables, because the network exposes a simple interface and absorbs the difficult part internally.

## 2. Protocols: The Rules of Communication
 
**Protocol**: a shared agreement on what messages look like, what they mean, and who speaks when.
 
**Human vs. Computer protocols:**
 
| Human Protocol | Computer Protocol |
|---|---|
| "Hi" ↔ "Hi" | DNS Request ↔ DNS Response |
| "Do you know where the nearest gas station is?" ↔ "Yes, it's on Bedford Street!" | DHCP Discover ↔ DHCP Offer |
 
Networks are also grouped by how much ground they cover:
- **PAN (Personal Area Network)**: a few meters around one person
- **LAN (Local Area Network)**: a home, office, or single building
- **MAN (Metropolitan Area Network)**: a city or campus region
- **WAN (Wide Area Network)**: multiple cities or countries
- **GAN (Global Area Network)**: the whole planet

## 3. How the Internet is Built
 
Three conceptual layers:
 
- **Network Edge**: the devices people actually use - personal computers, phones, smart appliances, company machines, and the servers in data centers
- **Access Networks**: home routers, mobile towers, and company networks that connect edge devices to the wider system
- **Core Networks**: the high-capacity backbone operated by large ISPs. It carries traffic between access networks over long distances.
 
**Equipment**
- **Endpoints:** computers, servers, phones,and IoT devices
- **Infrastructure:** wireless access points, routers, switches, and the links between them
 
**Physical media:**
- **Twisted pair**: typically 8 copper wires arranged in twisted pairs, which cancels out much of the electrical interference
- **Coaxial cable**: a copper core surrounded by a braided copper shield that blocks outside noise
- **Fiber optic**: glass strands carrying pulses of light with very few transmission errors
- **Wireless** — Wi-Fi, cellular, Bluetooth, microwave, and satellite signals

## 4. Packet Switching
 
**Packets**
The sender divides a large file or stream into **packets**, and each packet receives a destination address. Many networks restrict pacekt length, with **1500 bytes** being a typical ceiling.
 
**Circuit switching vs. Packet switching:**
|   | Circuit Switching | Pacekt Switching |
|---|--—|---|
| Path | One dedicated route is reserved before data flows | Each packet is routed on its own |
| Order of travel | Everything follows the same route | Packets from one message may take different routes |
| When a link fails | The connection breaks | Traffic is steered around the failure |

 The Internet relies mostly on **packet switching**, mainly because of its resilience.
 
**Store and Forward:** a router cannot start passing a packet along until the entire packet has arrived and been checked. Transmission speed is always capped by the link's bandwidth.
 
**Queueing** 
When packets arrive faster than the outgoing link can send them, the router holds the extras in a buffer, usually in its RAM. A full buffer forces the router to drop new arrivals.
 
**Bandwidth:**
- the maximum rate at which a link can carry data, measured in bits per second (**bps**)
- Time to transmit N bytes over bandwidth R = **N / R**

## 5. How Providers Connect

Rough hierarchy:
 
\`\`\`
End users -> Local/regional ISP -> Upper-tier ISP -> Tier 1 ISP <-> Tier 1 ISP (peering)
\`\`\`

 The Tier 1 providers exchange traffic with each other as equals through **peering agreements**, in which each side agrees to carry the other's traffic.
 A single packet commonly crosses **15+ routers**, along with many switches, and several different ISPs handle it before it arrives. No one organization controls the entire route, so each router simply makes its best effort.

## 6. Delay
 
Each node a packet passes through adds a small wait, called **nodal delay**.
It has 4 components:

\`\`\`
d_node = d_proc + d_queue + d_trans + d_prop
\`\`\`

| Component | What it measures |
|---|---|
| Processing delay | Inspecting the packet for errors and determining the outgoing port |
| Queueing delay | Time waiting in the buffer until the link is free |
| Transmission delay | Time placing all of the packet's bits onto the link |
| Propagation delay | The signal's physical travel time to the next node |

**Total delay** = sum of nodal delay (∑d_node) across all nodes in the path

**Terminology check:**
 
| Term | Meaning |
|------|---------|
| Node | A device/point in the path (router, switch, host) |
| Link | The connection/hop between two nodes |
| Line | The physical medium the link runs over |

## 7. OSI Model
 
The International Organization for Standardization (ISO) developed the **Open Systems Interconnection (OSI)** model in the late 1970s–1980s to classify protocols by responsibility. TCP/IP became dominant due to the Internet's growth, so OSI today is used mainly as a **reference model**.
 
Each layer communicates with the layer directly below it (via OS function calls); it passes information indirectly to its peer layer on the other device.
 
| Layer | Responsibility |
|-------|----------------|
| 7. Application | Shapes data into the form a specific application expects |
| 6. Presentation | Describes data in a format independent of any one system |
| 5. Session | Combines multiple conversations over a single connection |
| 4. Transport | Provides delivery that is either connection-based or connectionless |
| 3. Network | Handles worldwide addressing and route selection |
| 2. Data-Link | Handles local addressing and access to the shared medium |
| 1. Physical | Sends the raw bits over the medium |
 
**TCP/IP mapping:**
 
| Layer | TCP/IP Protocols |
|-------|------------------|
| 7. Application | HTTP, DNS, Skype |
| 6. Presentation | *not implemented* |
| 5. Session | *not implemented* |
| 4. Transport | TCP, UDP |
| 3. Network | IPv4, IPv6 |
| 2. Data-Link | Ethernet and other diverse protocols |
| 1. Physical | Fiber, copper, Wi-Fi, etc. |
 
**Encapsulation**
As a message moves down the stack on the sending machine, every layer **wraps it with its own header** containing instructions for its counterpart on the receiving machine. 

\`\`\`
Application layer:        [        Message         ]
Transport layer:      [  Ht  |      Message         ]
Network layer:     [  Hn  |  Ht  |      Message         ]
Link layer:      [  Hl  |  Hn  |  Ht  |      Message         ]
\`\`\`

Headers are stripped in **reverse order** as data moves up the stack on the receiving machine.
 
---

## Key Points to Remember
 
- Internet = network of interconnected smaller networks; no single entity controls the full path.
- Packet switching (vs. circuit switching) enables resilience and efficient rerouting.
- Bandwidth = bps; transmission time = N/R.
- Nodal delay = processing + queueing + transmission + propagation.
- Propagation delay has a physical floor set by the speed of light.
- OSI = 7-layer reference model; TCP/IP implements 5 of the 7 layers in practice.
- Encapsulation wraps data with headers layer by layer going down the stack, unwraps going up.`,
  },
  {title: "Study Notes: Application Layer - Network App Fundamentals",
slug: "application-layer-network-app-fundamentals",
date: "2026-09-03",
tags: ["Networking"],
excerpt: "Client-server vs. P2P architectures, sockets and addressing, what an application-layer protocol defines, and the transport service requirements behind TCP, UDP, and TLS.",
readTime: "10 min",
snippet: `Identifying a process:
IP address + port number
 
HTTP server  ->  port 80
Mail server  ->  port 25
 
www.example.com : 108.138.85.55 : 80`,
content: `## 1. Where Network Applications Run
 
A network application consists of programs, each living on a different end system. Routers and switches in the middle of the network only forward traffic, and none of them executes application code. 
This division of labor has a practical payoff - a new app only needs to be installed on end systems, with no changes required to the network core.

## 2. Two Architectural Styles

### Client-server
- **Server**: **always-on** host with a permanent IP address, and often sits in data centers for scaling
- **Clients**: machines that contact and communicate with the server, may have a different IP addresse on each connection, and never talk directly to another client
- Examples: HTTP (client: browser; server: web server), IMAP (client: mail app; server: mail server), FTP (client: FTP client; server: FTP server)
 
### Peer-to-peer (P2P)
- No dedicated, always-on server; arbitrary end systems **exchange data with each other directly**
- Peers request service from other peers and provide service in return. This gives **self-scalability**: a newcomer adds demand, but also adds upload bandwidth for others to use
- Tradeoff: keeping track of who holds what is harder than administering a handful of servers
- Example: P2P file sharing (BitTorrent)
 
## 3. Processes and Their Roles

A process is **a program in execution**. Two processes on the same host communicate via inter-process communication; processes on different machines share no memory, so they communicate by exchanging **messages** across the network instead.
- Client process: the one that opens the conversation
- Service (server) process: waits to be contacted
- Note: applications with P2P architectures still have both client and server processes internally - the same peer acts as a client while requesting a chunk of data and as a server while another peer is requesting a chunk from it
 
## 4. What an Application-Layer Protocol Defines

Two processes can only cooperate if they agree on a shared language.
An application-layer protocol specifies:
- **Message types** (e.g., request, response)
- **Message syntax**:what fields a message contains and how those boundaries between fields are marked
- **Message semantics**: what the content of each field means
- **Rules of engagement**: for when and how processes send and respond to messages
 
**Open protocols** are defined in public documents called RFCs. With the specification available to everyone, any company or developer can build software that **interoperates** correctly, which is why any browser can talk to any web server. Examples: HTTP, SMTP.
 
**Proprietary protocols** are owned/controlled by a specific company, and the exact details of their operation are not published in the same open way. Examples: Skype, Zoom.

## 5. Sockets: The Doorway to the Network
 
A process sends and receives messages through its **socket**, which acts like a doorway: the sending process pushes a message through its door and relies on the transport infrastructure beyond the door to carry the message to the socket at the receiving process. Every conversation involves **two sockets**, one on each end. 

Responsibility splits cleanly at that door:
 
- **Application side:** the developer controls message contents, protocol logic, the choice of transport service, and perhaps a few tuning parameters
- **Below the door:** the operating system runs the transport, network, and link layers. Routing and retransmission are never the application's job

The sockets are created and controlled from the application layer, but the heavy lifting behind them happens entirely in the lower layers.

## 6. Addressing a Process

**Addressing processes:** an IP address alone identifies a *host*, not a specific process on that host. One host typically runs many processes at the same time, so another identifier that can identify a process - the **port number**, a 16-bit value from 0 to 65535, does this job. The pair of IP address and port number singles out exactly one process.
 
Example port numbers:
- HTTP server: port 80
- Mail server: port 25
 
To send an HTTP message to \`www.example.org\`: IP address \`203.0.113.10\`, port number \`80\`.

The client side has a port as well. A client's operating system picks a temporary, unused port (an **ephemeral** port) for each new connection. Replies then find the correct socket, and two connections from the same machine never get mixed up.

## 7. Transport Service Requirements
 
What an application needs from the transport layer:
- **Data integrity**: whether the app can tolerate losing data; some apps (file transfer, web transactions) require 100% reliable transfer since a single missing or damaged byte can corrupt the entire file. Other apps (streaming audio) can usually tolerate some loss.
- **Timing**: how much delay the app can tolerate; interactive services like Internet telephony and interactive games becomes unusable when delay grows.
- **Throughput**: how much bandwidth/data rate the app needs to function well; some multimedia services need a minimum data rate to work correctly; "elastic apps" (file downloads, e-mail) simply use whatever rate is available. Throughput is the *actual* rate data is successfully transferred, which is different from bandwidth, the theoretical maximum capacity of a link.
- **Security**: encryption, data integrity guarantees, etc.

## 8. The Two Internet Transport Services
 
**TCP (Transmission Control Protocol) service:**
- **Connection-oriented**: requires a connection setup between client and server before data flows
- **Reliable in-order transport**: guarantees that bytes arrive complete and in sequence
- **Flow control**:  makes sure the sender **doesn't overwhelm the receiver**
- **Congestion control**: the sender backs off automatically whenever the network is overloaded
- Not provided: timing guarantees, minimum throughput, or encryption
 
**UDP (User Datagram Protocol) service:**
- Unreliable, **minimal** transfer between sending and receiving processes
- Not provided: delivery guarantee, reliability, flow control, congestion control, timing, throughput guarantees, encryption, or connection setup
Nearly everything TCP does is stripped away in exchange for low overhead and speed. Applications that need some of TCP's features on top of UDP must build them on their own, which is exactly the route QUIC takes (covered in the HTTP post).
 
Plain TCP and UDP sockets deliver bytes exactly as written. A password sent into the socket therefore traverse the Internet in readable form. 
**Transport Layer Security (TLS)** closes that gap by providing encrypted connections, integrity checking, and end-point authentication. Despite the name, TLS is **implemented at the application layer**. A program writes plaintext into a TLS library, the library encrypts it, and the ciphertext goes into an ordinary TCP socket. From the network's perspective, only scrambled bytes ever travel.
 
---
 
## Key Points to Remember
 
- Network applications run entirely on end systems; the core just moves bits — this is what makes rapid, permissionless app development possible.
- Client-server: always-on server, intermittently-connected clients. P2P: no always-on server, peers serve each other, self-scaling but harder to manage.
- A socket is the interface an application uses to hand data to (and receive data from) the transport layer.
- A host needs both an IP address and a port number to fully identify a specific process.
- Open protocols (RFC-defined) enable interoperability; proprietary protocols don't.
- TCP trades speed for reliability, flow control, and congestion control; UDP is minimal and fast but guarantees nothing.
- TLS adds encryption, integrity, and authentication on top of TCP at the application layer.`,
  },
  {title: "Study Notes: Application Layer - HTTP",
slug: "application-layer-http",
date: "2026-09-04",
tags: ["Networking"],
excerpt: "HTTP request/response mechanics, persistent vs. non-persistent connections, cookies, how HTTP/3 (QUIC)replaces TCP+TLS with a single faster handshake.",
readTime: "9 min",
snippet: `HTTP/2 over TCP                   HTTP/3 (QUIC)
----------------                    ----------------
+--------+---------+                +-----------+--------+
| HTTP/2 |   TLS   |   Application  | H2 (slim) |  QUIC  |
+--------+---------+                +-----------+--------+
|        TCP       |    Transport   |         UDP        |
+------------------+                +--------------------+
|        IP        |    Network     |         IP         |
+------------------+                +--------------------+`,
content: `## 1. Anatomy of a Web Page
 
A web page consists of objects (an HTML file, JPEG images, a Java applet, audio files, etc.), which can be stored across different web servers. 
Each object is reachable through a **URL** (Uniform Resource Locator), which combines a host name with a path:
\`\`\`
http://www.example.org/gallery/cat.jpg
       └─────┬───────┘└──────┬───────┘
          host name        path name
\`\`\`

## 2. Clients, Servers, and TCP
 
**HTTP (HyperText Transfer Protocol)** is the Web's application-layer protocol that governs how browsers and web servers converse, and it follows the **client-server model**. The client (browser) requests, receives, and displays web objects using HTTP while the server (web server software, e.g. Apache) sends objects in response to those requests.
 
HTTP rides on top of TCP, so evrey exchange begins with **a connection**: 
1. The client **initiates a TCP connection**, which creates a socket, to the server on **port 80**. Encrypted HTTPS uses port 443 instead.
2. The **server accepts** the connection.
3. Request and response messages travel back and forth.
4. The **connection is closed** afterward.
 
**HTTP is stateless**: the server keeps no memory of past client requests. This keeps the protocol simple: 
- There's no need to track state across a multi-step exchange
- Every request is **independent**, and there's no need to recover from a transaction that partially completed but never finished
- Tradeoff: any protocol that *does* maintain state is inherently more complex. History has to be tracked, and if the client or server crashes, their two views of that state may become inconsistent and need to be reconciled.

## 3. Request Messages

HTTP request messages are **plain ASCII** (human-readable format), for example:
 
\`\`\`
GET /gallery/index.html HTTP/1.1
Host: www.example.org
User-Agent: ExampleBrowser/12.0
Accept: text/html
Accept-Language: en-ca
Connection: keep-alive
\`\`\`
 
The general layout has three zones, with a carriage return and line feed (CRLF) ending every line:
\`\`\`
┌────────────────────────────────────────────┐
│  method   SP   URL   SP   version   CRLF   │  ← request line
├────────────────────────────────────────────┤
│  header-name : value                CRLF   │  ⎫
│  header-name : value                CRLF   │  ⎬ header lines
│  ...                                       │  ⎪
│  header-name : value                CRLF   │  ⎭
├────────────────────────────────────────────┤
│  CRLF                                      │  ← blank line (end of headers)
├────────────────────────────────────────────┤
│  entity body (optional)                    │
└────────────────────────────────────────────┘
\`\`\`

**HTTP methods:**
- **GET**: the most common method; small amounts of data can ride along inside the URL after a \`?\` (e.g. \`www.somesite.com/search?q=lighthouse&sort=new\`).
- **POST**: The user's input travels in the entity body instead of the URL, so it stays out of browser history and server logs that record URLs.
- **HEAD**: requests only the headers that would be returned for a GET on that URL, with no body attached. It is a cheap way to inspect a file's size or modification date without downloading the file.
- **PUT**: uploads a new object to the server, completely replacing whatever file already exists at that URL, with the new content carried in the entity body.

## 4. Response Messages and Status Codes

A response mirrors the structure of a request: a status line, header lines, a blank line, and then the body.
 
\`\`\`
HTTP/1.1 200 OK
Date: Tue, 06 Oct 2026 14:02:11 GMT
Server: ExampleServer/2.4
Content-Type: text/html; charset=utf-8
Content-Length: 1456
 
<!doctype html>
<html> ... </html>
\`\`\`
 
The three-digit **status code** on the first line summarizes the outcome. The leading digit identifies the family: 2xx for success, 3xx for redirection, 4xx for a problem on the client's side, and 5xx for a problem on the server's side. Common codes:
- **200 OK**: the request succeeded, and the requested object follows in the message
- **301 Moved Permanently**: the requested object now lives elsewhere, and the new address is given later in the message (\`Location:\` field)
- **400 Bad Request**: the server couln't understand the request
- **404 Not Found**: the requested document wasn't found on this server
- **505 HTTP Version Not Supported**: the server does not speak the protocol version the client used

## 5. Non-persistent vs. persistent HTTP

**RTT (Round-Trip Time)** measures how long a small packet takes to reach the server and return.

**Non-persistent HTTP** response time per object breaks down into: 
- **one RTT** to initiate the TCP connection
- **one RTT** for the HTTP request
- the first few bytes of the response to come back
- the actual object/file transmission time
Each object costs **two round trips** plus the object's own transmission time. Operating-system resources are also consumed for every connection opened. Browsers compensate by opening several connections in parallel, which hides some of the delay but adds even more overhead.

**Persistent HTTP** *leaves the connection open* after the response. Later requests between the same pair of hosts reuse it, so the setup cost is paid **once**, cutting response time roughly in half.

| | Non-persistent HTTP | Persistent HTTP (HTTP/1.1) |
|---|---|---|
| Connection | Opened, at most one object sent, then closed | Opened once; stays open |
| Objects per connection | One | Multiple objects over the same connection |
| Result | Downloading multiple objects requires multiple connections | Client sends new requests as soon as it encounters a new referenced object |

## 6. Statelessness and Cookies

A web server running plain HTTP remembers nothing about earlier requests, because the protocol is **stateless**. Every request stands alone; no multi-step exchange has to be tracked, and nothing has to be repaired if a transaction is abandoned halfway. Protocols that do keep state are more complicated, because history has to be stored and because a crash on either side can leave the two parties with conflicting views that must be reconciled.

The drawback is obvious for services that need continuity across many requests.  **Cookies** supply it by carrying a small piece of state inside the messages themselves:
- a \`Set-Cookie\` header line in the HTTP response
- a \`Cookie\` header line in subsequent HTTP requests
- a small cookie file that the browser stores on the visitor's computer
- a database on the website's back end
On a user's first visit, the site creates **a unique ID (the cookie)** and a matching entry in its backend database; every later request from that user to the same site carries the cookie value in its header, letting the site "recognize" the user.
 
Cookies are used for authorization, shopping carts, recommendations, and maintaining session state (e.g., webmail). The underlying challenge cookies solve is keeping state at the protocol endpoints across multiple transactions, using the messages themselves as the carrier.
 
A related privacy note: **third-party (tracking) cookies** set by a domain the user did not directly choose to visit, such as an ad network embedded in a page, let that third party recognize the same browser across many unrelated sites, effectively tracking browsing behavior and enabling targeted ads based on that history. A **first-party cookie**, by contrast, comes from the site the user actually navigated to.

## 7. From HTTP/2 to HTTP/3 (QUIC)

**What HTTP/2 improves**
- Many requests and responses share one TCP connection, each tagged with a stream ID so the pieces can be told apart (**multiplexing**).
- Objects no longer queue one behind another, as they did in HTTP/1.1.
 
**What is still wrong**
- Every stream depends on a single TCP connection, which delivers bytes strictly in order.
- One lost packet freezes all streams until the retransmission arrives. Data from other streams that already got through sits in a buffer, undelivered. This effect is called **stalling** (or head-of-line blocking).
- Browsers keep opening several parallel connections to limit the damage, the same workaround used under HTTP/1.1.
- HTTP/2 has no encryption of its own. Security comes from running TLS over plain TCP.

**HTTP/3: the fix**
- HTTP/3 runs on **QUIC** (Quick UDP Internet Connections), a protocol built into applications and carried over UDP.
- QUIC supplies reliability, congestion control, authentication, and encryption itself, handled separately for each stream.
- A lost packet delays only its own stream, and the others keep flowing.
- Google uses it widely, for example in Chrome and the mobile YouTube app.

\`\`\`
  HTTP/2 over TCP                       HTTP/3 (QUIC)
 ----------------                     ----------------
+--------+--------+                +-----------+--------+
| HTTP/2 |  TLS   |   Application  | H2 (slim) |  QUIC  |
+--------+--------+                +-----------+--------+
|       TCP       |    Transport   |          UDP       |
+-----------------+                +--------------------+
|        IP       |    Network     |          IP        |
+-----------------+                +--------------------+
 
TLS + TCP  -->  merged into QUIC, which now sits on UDP instead of TCP
\`\`\`

**Faster connection setup**
- TCP with TLS needs two handshakes in sequence, one for transport and one for security, before any data moves.
- QUIC combines them into a single handshake, so data can flow after one round trip (**1-RTT**).
- On a repeat visit, the client reuses a stored session ticket from the earlier connection. Encryption and authentication are already settled, so the first packet can carry data (**0-RTT**).

\`\`\`
  TCP + TLS handshake                        QUIC handshake
  --------------------                     --------------------
Client            Server                 Client            Server
  |                  |                     |                  |
  |------ SYN ------>|                     |---- Initial ---->|
  |                  |                     |                  |
  |<---- SYN-ACK ----|      RTT 1          |<- Handshake done -|      RTT 1
  |                  |                     |                  |
  |-- ClientHello -->|                     |----- Data ------>|
  |                  |
  |<- ServerHello, --|      RTT 2
  |    Finished -----|
  |                  |
  |----- Data ------>|
 
Total: 2 RTTs before data                Total: 1 RTT before data
\`\`\`
 
**Quick comparison**
 
| | HTTP/2 | HTTP/3 |
|---|---|---|
| Transport | TCP | UDP (through QUIC) |
| Effect of one lost packet | Stalls all streams | Stalls one stream |
| Setup before data | 2 handshakes (TCP, then TLS) | 1 round trip (0 on a repeat visit) |
| Encryption | Added separately with TLS | Built into QUIC |
 
---

## Key Points to Remember
 
- HTTP is stateless by design; cookies are the mechanism sites use to layer state back on top of it.
- Persistent HTTP (HTTP/1.1) cuts connection overhead versus non-persistent HTTP by reusing one TCP connection for multiple objects.
- HTTP/3 (QUIC, over UDP) removes head-of-line blocking across streams and shortens the handshake to 1-RTT (or 0-RTT on reconnect).
`},
  {title: "Study Notes: Application Layer - E-Mail (SMTP and IMAP)",
slug: "application-layer-email-smtp-imap",
date: "2026-09-05",
tags: ["Networking"],
excerpt: "How SMTP pushes mail between servers, why it has no built-in authentication, and how IMAP is what actually lets a device retrieve mail afterward.",
readTime: "5 min",
snippet: `S: 220 burgerplace.com
C: HELO crepes.fr
S: 250  Hello crepes.fr, pleased to meet you
C: MAIL FROM: <alice@crepes.fr>
S: 250 alice@crepes.fr... Sender ok
C: RCPT TO: <bob@burgerplace.com>
S: 250 bob@burgerplace.com ... Recipient ok`,
content: `## 1. The Moving Parts of E-Mail
 
E-mail has three major components working together:
- **User agents**: the programs people use to write, edit, and read messages (e.g., Outlook, Gmail, an iPhone mail client); outgoing and incoming messages are stored on the server, not just on the device.
- **Mail servers**: hold a **mailbox** for each user, where incoming messages accumulate, and an outgoing **queue** for outbound mail waits for its turn.
- **SMTP (Simple Mail Transfer Protocol)**: the protocol mail servers use to send messages to one another.

**Scenario — Noa sends an e-mail to Danny:**
1. Noa composes a message in her user agent, addressed to \`danny@example.com\`.
2. Noa's user agent passes the message to her own mail server using SMTP; it's placed in the outgoing message queue.
3. Noa's mail server, acting as SMTP client, opens a TCP connection to Danny's server.
4. The SMTP client sends Noa's message over that connection.
5. Danny's mail server places the message into his mailbox.
6. Danny opens his user agent later and reads the message.
\n

The transfer in step 4 is **direct**: the sending server connects straight to the receiving server, with no intermediate relay in the standard picture. The sending server plays the SMTP *client*, and the receiving server plays the SMTP *server*

## 2. How SMTP Works

**SMTP (specified in RFC 5321)** uses TCP to reliably transfer a message from a client (the mail server initiating the connection) to a server, on **port 25**. 
There are three phases: 
- **Handshaking**: a greeting in which the two servers introduce themselves
- **Transfer**: one or more messages are delivered
- **Closure**: the session ends
Like HTTP, it's a command/response interaction. Commands are sent as ASCII text, and each respons carries a three-digit status code followed by a text a phrase. Notably, there is **no authentication** between servers.

**Sample SMTP interaction:**
\`\`\`
S: 220 burgerplace.com
C: HELO crepes.fr
S: 250  Hello crepes.fr, pleased to meet you
C: MAIL FROM: <noa@crepes.fr>
S: 250 noa@crepes.fr... Sender ok
C: RCPT TO: <danny@burgerplace.com>
S: 250 danny@burgerplace.com ... Recipient ok
C: DATA
S: 354 Enter mail, end with "." on a line by itself
C: Do you like ketchup?
C: How about pickles?
C: .
S: 250 Message accepted for delivery
C: QUIT
S: 221 burgerplace.com closing connection
\`\`\`
\n

What each step accomplishes:
- \`HELO\` identifies the connecting server.
- \`MAIL FROM\` names the sender, and \`RCPT TO\` names a recipient.
- \`DATA\` announces that the message content follows. A line consisting solely of a period marks its end.
- \`QUIT\` closes the session.

## 3. The Message Itself: Content versus Envelope

- RFC 5321 describes the SMTP **protocol** that servers use to exchange mail
- RFC 5322 (the successor to the older RFC 2822) describes the **format of the e-mail message**, much as HTML defines syntax for web documents)

Every message has a **header** block (with lines such as \`To:\`, \`From:\`, \`Subject:\`), then an empty line, then the **body** (the actual message, ASCII characters only). 
These header lines live *inside* the body of what SMTP transmits, so they are different from the SMTP-level \`MAIL FROM:\` / \`RCPT TO:\` commands used during the handshake.

## 4. Reading Mail: Access Protocols

SMTP stops once a message is stored on the *recipient's* mail server. Pulling messages down to a phone or laptop is a different job, handled by a **mail access protocol**:
- **IMAP (Internet Mail Access Protocol, RFC 3501)**: messages stay on the server, while the user agent handles retrieval, deletion, and folder management for messages.
- **HTTP-based webmail** (Gmail, Hotmail, and Yahoo!Mail): shows mail through a web page. Behind the page, SMTP handles sending, and IMAP or POP handles retrieval.

## 5. SMTP Compared with HTTP

| Aspect | HTTP | SMTP |
|---|---|---|
| Direction of data flow | Client **pulls** objects from a server | Client **pushes** a message to a server |
| Interaction style | ASCII commands, replies with status codes | ASCII commands, replies with status codes |
| Several objects | Each object travels in its own response | Everything travels together in one multipart message |
| Connections | Persistent or non-persistent | Persistent |
| Content format | Any data | Header and body restricted to 7-bit ASCII |
| End of message | Length or connection signals | A line with only a period (\`CRLF.CRLF\`) |

**Problems with SMTP:**
- Communication happens between servers; client-to-server communication is left undefined by the protocol itself.
- There's **no authentication** between servers.
- A single \`MAIL FROM\` can be paired with multiple \`RCPT TO\` commands.
- The **envelope** (the SMTP-level sender/recipient info) differs from the message's own header content — this is how BCC works, since a BCC'd recipient is in the envelope but not shown in any header seen by other recipients.
- The end of the \`DATA\` section is marked by a line containing only a period — which raises the question of what happens if a user's actual message needs to contain a line that's just a period.
- SMTP was designed to carry ASCII text, not binary data, so non-text content like photos and videos has to be encoded into text and wrapped using MIME, which specifies the data type being carried.
 
---

## Key Points to Remember
 
- SMTP pushes mail server-to-server; this is the opposite of HTTP's client-pull model.
- There's no authentication built into SMTP's server-to-server handshake.
- A separate access protocol (IMAP, or HTTP-based webmail) is needed to actually retrieve mail down to a device — SMTP only handles delivery to the receiver's server.
`},
  {title: "Study Notes: Application Layer - DNS",
slug: "application-layer-dns",
date: "2026-09-07",
tags: ["Networking"],
excerpt: "The DNS hierarchy, iterated versus recursive lookups, caching, and resource records",
readTime: "8 min",
snippet: `
             Root name servers
          /          |         \\
  .com servers  .org servers  .net servers
    /    \\            \\          \\
shp.com  exam.com  study.org    example.net`,
content: `## 1. Why Names Need Translating
 
Hosts and routers on the Internet carry two kinds of identifiers. An **IP address** (32 bits in IPv4) is what the network actually uses to deliver datagrams. A **hostname** such as \`www.example.org\` is what people can remember and type. A service must convert one into the other, in either direction, at enormous volume. That something is the **Domain Name System (DNS)**.
 
DNS is really two things at once:
- A **distributed database** layered across numerous name servers
- An **application-layer protocol** that hosts and name servers use to ask questions and return answers
 
Name resolution is a core Internet function, yet it is implemented as an ordinary application-layer protocol. The complexity lives at the network's edge, and the core stays simple.
  
## 2. What DNS Provides
 
- **Hostname-to-address translation**, the headline service
- **Host aliasing:** one machine can answer to several names. Every alias simply points back to the single **canonical** name
- **Mail server aliasing:** a domain's mail can be handled by a differently named host
- **Load distribution:** a busy site with replicated servers can map one name to many IP addresses, rotating through them so that traffic spreads out

## 3. Why One Central Server Cannot Work

- **Single point of failure:** if that server went down, name resolution for the entire Internet would stop
- **Traffic volume:** one machine would have to absorb every query on the planet
- **Distance:** users far from the server would suffer long delays on every lookup
- **Maintenance:** one database would need constant updates from every organization in the world

## 4. A Hierarchy of Servers
 
The answer is a tree of servers, each responsible for one slice of the namespace:
 
\`\`\`
                   Root name servers
              /            |            \\
      .com servers    .org servers   .net servers      <- TLD servers
        /     \\            |            /      \\
  shop.com  ebooks.com  study.org  example.net  exam.net    <- authoritative servers
\`\`\`

### Root name servers
- When a server is stumped by a name, the root gets the question
- There are 13 logical root server identities, each replicated in hundreds of locations around the world.
- **Internet Corporation for Assigned Names and Numbers (ICANN)** administers the root servers.

### Top-level domain (TLD) servers
- Handle \`.com\`, \`.org\`, \`.net\`, \`.edu\`, and the rest, along with every country-code domain such as \`.ca\`, \`.fr\`, or \`.jp\`. 
- Specialized registries operate them. 
- Network Solutions maintains the official registry behind \`.com\` and \`.net\`, while Educause handles \`.edu\`.

### Authoritative servers
- Belong to an organization (or to a hosting provider acting on its behalf).
- Store the official name-to-address records for the machines the organization names.

### Local DNS servers
- A helper layer rather than part of the tree. 
- A host's queries always go to its local server first, which is usually operated by the ISP. 
- On macOS, \`scutil --dns\` reveals which resolver is configured; on Windows, \`ipconfig /all\` does the same.

## 5. Resolving a Name Step by Step
 
Suppose a browser needs the address of \`www.harborbooks.com\`. A simplified version of the lookup:
 
1. The host asks its local DNS server.
2. On a cache miss, the local server asks a root server, which points to the \`.com\` TLD servers.
3. A \`.com\` TLD server points to the authoritative server for \`harborbooks.com\`.
4. That authoritative server returns the IP address of \`www.harborbooks.com\`.
5. The local server hands the answer to the host and remembers it.
 
**Iterated query:** a contacted server either answers or hands back a referral to the *next* server to try. The local server follows every referral on its own, stepping from server to server.
 
**Recursive query:** the server that receives it takes over completely, chasing the name down and returning only the final result. Work shifts onto that server, so heavy use near the top of the tree risks overloading it.
 
**Caching** is what keeps the system fast. Local servers keep recent answers, each valid for a time limit (the *ttl* field of a record). Cached TLD server addresses let them skip the root for most lookups. The tradeoff is that a cached answer can be out of date until its time limit expires.

## 6. Resource Records
 
Every record is a four-field tuple: \`(name, value, type, ttl)\`. The type determines how the first two fields are read:
 
| Type | Meaning of \`name\` | Meaning of \`value\` |
|---|---|---|
| **A** | A hostname | Its IP address |
| **CNAME** | An alias | The canonical (real) name, for example \`www.example.org\` really being \`webfarm-east.hosting.example\` |
| **MX** | A domain | The mail server that accepts e-mail for the domain (Mail Exchanger) |
| **NS** | A domain, such as \`lanternworks.example\` | The hostname of a server with the final word on that domain |
 
A fictional startup, Lantern Works, registers \`lanternworks.example\` through a DNS registrar. The company supplies the hostnames and IP addresses of its two authoritative servers, a primary and a backup. The registrar then inserts two records into the TLD server for the parent zone:
 
\`\`\`
(lanternworks.example, ns1.lanternworks.example, NS)
(ns1.lanternworks.example, 198.51.100.7, A)
\`\`\`
 
Next, the company runs its own authoritative server at \`198.51.100.7\` and fills it with records for its services: an A record for \`www.lanternworks.example\`, and an MX record for \`lanternworks.example\` that directs incoming e-mail to the right mail host.
 
## 8. Attacks on DNS and Defenses
 
### DDoS against root servers
- **Flooding the roots with traffic** so that legitimate queries cannot get through
- Traffic filtering helps, and local servers cache TLD addresses, so most lookups bypass the roots anyway
- Flooding TLD servers is potentially more dangerous

### Spoofing
- **Intercepting a query** and returning a forged reply, or poisoning a resolver's cache with bogus records
- **DNSSEC** (RFC 4033) counters this by adding authentication and message integrity to DNS data

---
 
## Key Points to Remember
 
- DNS answers lookups using a tree of servers (root, then TLD, then authoritative) plus aggressive caching.
- A central design could not handle the query volume, the distances involved, or the reliability requirements.
- Local servers sit in front of the hierarchy and answer from cache whenever they can.
- Iterated queries return a referral to the next server, while recursive queries make the contacted server finish the job.
- Resource records (A, CNAME, MX, NS) carry the actual data.
- DNSSEC defends against forged answers by adding authentication.
`},
  {title: "Study Notes: Transport Layer - Multiplexing, UDP, and Reliable Data Transfer",
slug: "transport-layer-multiplexing-udp-rdt",
date: "2026-09-09",
tags: ["Networking"],
excerpt: "Multiplexing and demultiplexing, UDP's no-frills header and checksum, and the rdt1.0-3.0 progression through Go-Back-N and Selective Repeat pipelining.",
readTime: "11 min",
snippet: `Go-Back-N: Sender
[A][A][S][S][S][S][U][U][ ]
      ^send_base  ^nextseqnum
 
Go-Back-N: Receiver
[A][A][ ][X][X][X][ ][ ][ ]
      ^rcv_base
 
A=ACKed S=sent U=usable X=out-of-order`,
content: `## 1. Role of the Transport Layer
 
- Provides **logical communication** between application processes on different hosts; end-to-end from the application's point of view, even though data physically passes through every router in between.
- **Sender**: **splits** application messages **into segments**, and passes them to the network layer.
- **Receiver**: **reassembles** segments **into messages**, and delivers them to the right socket.
- TCP: reliable, ordered, congestion-aware, flow-controlled, connection-based.
- UDP: a thin layer over IP with no delivery or ordering guarantees.
- Sender-side steps: message arrives from application → header fields determined (ports, etc.) → segment created → handed to IP.
- Receiver-side steps: segment arrives from IP → header checked → application message extracted → demultiplexed up to the correct socket.

## 2. Delivering Segments to the Right Socket

- A **socket** is the in-memory endpoint a program uses to send and receive; a **port** is the number that labels it.
- **Multiplexing** (sender): gather data from many sockets and tag each chunk with source and destination ports.
- **Demultiplexing** (receiver): read those tags and hand each segment to the matching socket.
- Every IP datagram carries source/destination IP addresses; every segment inside carries source/destination port numbers. Both together route a segment to the correct socket.

\`\`\`
                32 bits
+------------------+------------------+
|  source port #   |    dest port #   |
+------------------+------------------+
|         other header fields         |
+-------------------------------------+
|                                     |
|      application data (payload)     |
|                                     |
+-------------------------------------+
         TCP/UDP segment format
\`\`\`

**UDP sockets (connectionless):**
- Created with \`socket(AF_INET, SOCK_DGRAM)\`, then reserves a local IP and port with \`.bind(myaddr, port)\`.
- Matched on destination IP and port only, so different senders targeting the same port share one socket.
- Each outgoing datagram names its destination explicitly.

**TCP sockets (connection-oriented):**
- Created with \`SOCK_STREAM\`; identified by a full **4-tuple** **(source IP, source port, dest IP, dest port)**.
- One listening port can serve many clients, each with its own socket.
- Example: three segments all addressed to to port 80 can reach three sockets if their source addresses or ports differ.

## 3. Connectionless Transport: UDP
 
- Defined in RFC 768 (1980) — adds almost nothing to IP's best-effort delivery.
- Segments may be lost or delivered out of order.
- **Connectionless**: no handshaking, and each segment is handled independently.
 
**Why UDP exists:**
- No setup delay → data flows immediately.
- No connection state at sender or receiver. (**Connection state** = sequence/ACK numbers, unACKed data, the advertised receive window, buffered out-of-order segments, and active timers that both sides track for the life of a connection)
- Small header → low overhead.
- No congestion control: the application sets its own sending rate, even under congestion.
 
**Typical uses:** streaming multimedia (loss-tolerant, rate-sensitive), DNS, SNMP, HTTP/3. Any reliability/congestion control they need is built at the **application layer**, not the transport layer.
 
**UDP header fields:**
 
\`\`\`
                32 bits
+------------------+------------------+
|  source port #   |    dest port #   |
+------------------+------------------+
|      length      |     checksum     |
+-------------------------------------+
|                                     |
|      application data (payload)     |
|                                     |
+-------------------------------------+
            UDP segment format
 
length   = bytes in the segment, including header
checksum = detects bit errors
\`\`\`
 
**Internet checksum:**
- Sender treats the segment (header + IP addresses) as a sequence of 16-bit integers, adds them (one's-complement sum), stores the result in the checksum field.
- Receiver repeats the addition and compares to the checksum field.
- Mismatch → error detected and the segment is discarded. 
- Match → probably fine, but not a guarantee (some error patterns can cancel out).

## 4. Reliable Data Transfer (RDT)

**The problem:**
- Applications want a "reliable channel", but IP may lose, corrupt, or reorder packets.
- Protocol complexity depends on how the channel misbehaves.
- Sender and receiver only knows what the other reports, so status travels in messages.
 
\`\`\`
| Version | Channel assumption | What it adds | Key detail |
|---|---|---|---|
| rdt1.0 | Perfect channel: no errors, no loss | Nothing; sender sends, receiver reads | Baseline only; fails silently on a real channel |
| rdt2.0 | Bits can be corrupted | Checksum; ACK ("got it OK") / NAK ("had errors, resend"); stop-and-wait (send one packet, wait for the response before the next) | Fatal flaw: a corrupted ACK/NAK leaves the sender unsure, and blind resends risk duplicates |
| rdt2.1 | Same, but ACKs/NAKs can be corrupted too | Sequence numbers (0/1, alternating; enough since only one packet is in flight) | Garbled reply → resend; receiver discards duplicates by seq number; doubles the states each side tracks; receiver never knows if its last ACK/NAK arrived, but seq numbers make that harmless |
| rdt2.2 | Same as 2.1 | NAK-free: ACKs only | Receiver re-ACKs the last good packet's seq number; a duplicate ACK triggers a resend, like a NAK (TCP's approach) |
| rdt3.0 | Packets (data or ACKs) can be corrupted **or lost** | Countdown timer; resend if no ACK within a "reasonable" time | Delayed-not-lost packets still work, since seq numbers catch duplicates. Scenarios: no loss; data lost (timeout + resend); ACK lost (redundant resend, no double delivery); premature timeout (duplicate ACK ignored) |
\`\`\`
 
**Performance (stop-and-wait):**
- Transmission time = Packet Size (in bits) / Link Bandwidth (in bps)
- Utilization time = fraction of time the sender is actually transmitting = (L/R) / (RTT + L/R)
 
**Pipelining:**
- Keeps multiple unACKed packets in-flight.
- Needs a larger sequence-number range and buffering at sender/receiver.
- 3-packet pipelining triples utilization, but still far from saturating the link.
- Two designs: **Go-Back-N** and **Selective Repeat**.
 
**Go-Back-N (GBN):**
- Up to **N sent-but-unacknowledged packets in flight at once**; N is the window size.
- ACKs are **cumulative**: ACK(n) covers everything up through n; window slides to n+1 on receipt of ACK(n).
- One timer for the oldest in-flight packet; on timeout, resend packet n *and everything after it* in the window.
- Receiver: ACKs the highest in-order sequence number so far (duplicates possible); out-of-order packets are either discarded or buffered, but never delivered to the application out of order.
- Example (N=4): losing packet 2 causes repeated ACK-1 responses as 3/4/5 arrive and get discarded; timeout on packet 2 resends 2 through 5, even though 3–5 already arrived once.
 
**Selective Repeat (SR):**
- Also a pipelined protocol with a window of N packets, but it fixes Go-Back-N's weakness.
- Sender resends only the packets that were **actually lost**.
- Receiver **individually ACKs** every correctly received packet and **buffers out-of-order ones** for in-order delivery later.
- Each packet gets its own timer, unlike GBN with a single timer; timeout resends only that one packet.
- Sender logic: send if next seq # is in window; on timeout(n), resend only n; on ACK(n) in window, mark received, slide window base forward if n was the smallest unACKed.
- Receiver logic: packet in [rcvbase, rcvbase+N-1] → ACK it, buffer if out of order or deliver (plus any buffered ones) if it fills the gap; packet in [rcvbase-N, rcvbase-1] → re-ACK (covers a possibly-lost prior ACK); anything else → ignore.
- Example (N=4): losing packet 2 causes 3/4/5 to get buffered individually (ack3, ack4, ack5); once 2 finally arrives, 2 through 5 all deliver at once.
- Tradeoff vs. GBN: SR needs receiver buffering for up to N packets but avoids re-sending packets that already arrived.
- Cumulative ACKs are more resilient to ACK loss in general — one ACK implicitly confirms everything up to that point.
 
---

## Key Points to Remember
 
- Ports identify processes; sockets are the live (IP, port)-bound objects processes read/write through.
- UDP demultiplexes on destination (IP, port); TCP demultiplexes on the full 4-tuple.
- UDP trades reliability for speed/simplicity — no handshake, no state, no congestion control.
- RDT builds up piece by piece: **checksums catch corruption, sequence numbers catch duplicates, ACKs/NAKs report status, timeouts catch loss**.
- Stop-and-wait wastes bandwidth; **pipelining (GBN or SR) keeps multiple packets in flight to improve utilization**.
- GBN: cumulative ACKs, simple receiver, **resends everything after a loss**.
- SR: individual ACKs + buffering, **resends only what's lost**.
`},
  {title: "Study Notes: Transport Layer - TCP and QUIC",
slug: "transport-layer-tcp-quic",
date: "2026-09-14",
tags: ["Networking"],
excerpt: "TCP segment structure, sequence/ACK numbers, RTT and retransmission, flow control, the three-way handshake and connection close, plus a QUIC comparison.",
readTime: "8 min",
snippet: `TCP + TLS handshake            QUIC handshake
--------------------        --------------------
 Client      Server          Client      Server
  |              |             |            |
  |---- SYN ---->|             |- Initial ->|
  |<-- SYNACK ---|  RTT 1      |<-- done ---|  RTT 1
  |-ClientHello->|             |--- Data -->|
  |<-ServerHello-|  RTT 2
  |---- Data --->|`,
content: `## 1. Connection-Oriented Transport: TCP

**What TCP offers:** 
- **Point-to-point**: one sender, one receiver, data flowing both ways (RFCs 793, 1122, 2018, 5681, and 7323).
- **Reliable, in-order byte stream** with no message boundaries: TCP does not remember where each \`send()\` ended, so applications add their own delimiters or length prefixes.
- **Pipelined**: doesn't wait for an ACK before sending the next chunk of data; congestion/flow control set the sender's window size.
- **Cumulative ACKs**, several segments in flight, and a rate limited by both receiver capacity and network conditions.
- **Connection-oriented**: handshake to open, explicit close to finish.
- **Flow controlled** — sender can't overwhelm the receiver
- Each segment carries at most one **MSS** (maximum segment size) of payload.

**Opening a connection (three-way handshake):**
1. Client picks initial seq *x*, sends SYNbit=1, Seq=x
2. Server picks initial seq *y*, replies SYNbit=1, Seq=y, ACKbit=1, ACKnum=x+1 (SYNACK; the SYN itself consumes one sequence number)
3. Client replies ACKbit=1, ACKnum=y+1 — may already carry data

**Note:** 
- Sequence number 0 is never actually used as a real initial value
- Each direction picks its own random starting number and numbers independently

**Segment structure:**
 
| Field | Purpose |
|---|---|
| Source/dest port # | Socket identification |
| Sequence number | Counts *bytes* into the stream, not segments |
| Acknowledgement number | Next expected byte; ACK bit marks a valid ACK |
| Header length | Length of the TCP header |
| C, E bits | Congestion notification |
| RST, SYN, FIN bits | Connection management (restart / start / finish) |
| Receive window (rwnd) | Flow control — bytes receiver can accept |
| Checksum | Internet checksum |
| Options | Optional extra header fields |
| Application data | Payload |

**Sequence numbers and ACKs:**
- **Sequence number** = byte-stream number of the **first byte in a segment** (e.g., seq 500 + 200 bytes → next segment starts at seq 700)
- **ACK number** = **next expected byte**, cumulative
- Out-of-order handling is left to the implementor by spec

Example: a user types one character into a remote terminal and the server echoes it:
 
| Step | Direction | Seq | ACK | Data | Explanation |
|---|---|---|---|---|---|
| 1 | A → B | 1000 | 5000 | 'Q' | A sends the character and, in the same segment, says it expects byte 5000 next from B |
| 2 | B → A | 5000 | 1001 | 'Q' | B returns the echo and acknowledges A's byte 1000 by asking for 1001 |
| 3 | A → B | 1001 | 5001 | none | A acknowledges B's echoed byte; nothing new to send |
 
With one byte per segment, each ACK value is simply the last received sequence number plus one.

**Reliable transfer:**

*<u>Choosing the timeout</u>:*
- Timeout must exceed RTT, but RTT varies. 
  - Too short → premature timeouts (timer expiring before the ACK arrives, even though nothing was actually lost)
  - Too long → slow reaction to real loss
- **SampleRTT** = time from segment sent to its ACK received (retransmissions excluded)
- **EstimatedRTT** smooths SampleRTT by **averaging recent measurements** rather than reacting to one sample
 
*TCP sender (simplified):*
- Data from application → create segment with seq #, start timer if not running (tracks the oldest unACKed segment), expiration = TimeOutInterval
- Timeout → retransmit the segment that timed out, and restart timer
- ACK received → update what's ACKed; restart timer if segments remain unACKed
 
*TCP receiver (RFC 5681):*
| Event | Action |
|---|---|
| Expected segment, everything earlier already ACKed | Delayed ACK — wait up to 500ms, then ACK |
| Expected segment, one earlier ACK still pending | Send one cumulative ACK for both |
| Higher-than-expected segment (gap) | Immediate duplicate ACK for next expected byte |
| Segment fills the gap's lower edge | Immediate ACK for the new position |

*Retransmission scenarios:*
- Lost ACK → sender's timer expires, resends; receiver re-ACKs the duplicate
- Premature timeout → a later cumulative ACK arrives anyway; the window advances, extra duplicate ACKs are ignored
- Cumulative ACK covering an earlier lost ACK → nothing to repair, since the later ACK covers it
 
*Fast retransmit:*
- Upon receiving **three additional duplicate ACKs** (four total with the same number) → strong signal of loss, even before timeout
- Sender immediately resends the smallest unACKed sequence number, skipping the wait for timeout

**Flow control:**
- Problem: packets arrive faster than the application reads them, overflowing the receiver's buffer
- Fix: the receiver advertises free buffer space via **rwnd (receive window)** in every TCP header
- **RcvBuffer** size set by OS/socket options (e.g., 4096 bytes)
- Sender limits unACKed in-flight data to **rwnd** bytes
- Flow control protects the receiver; congestion control protects the network
 
**Closing a connection:**
- Each side sends a segment with **FIN bit = 1** to close its own direction
- A received FIN gets ACKed; that ACK can combine with the receiver's own FIN ("FINACK") if it's also ready to close
- Simultaneous FIN exchanges from both sides are handled correctly

## 2. QUIC: A Reliable Transport Built on UDP
 
- Developed by Google (2012), later standardized by the Internet Engineering Task Force (IETF)
- **Runs over UDP**, adds **TCP-level reliability**, **TLS encryption**, and **stream multiplexing**
- Motivation: with many streams on one TCP connection, a single lost packet blocks all of them
 
| TCP + TLS limitation | QUIC improvement |
|---|---|
| Needs multiple round trips for separate TCP + TLS handshakes | One combined handshake: 1 RTT, or 0 for a known server |
| One lost packet delays every stream | Streams are independent; a loss only affects its own |
| TCP lives in the OS kernel and changes slowly | QUIC lives in user space and updates with the application |
| TLS runs above TCP as a separate layer | TLS 1.3 is built in |
  
---

## Key Points to Remember
- TCP sequence numbers **count bytes**, not segments; ACKs are cumulative and NAK-free
- Triple duplicate ACKs trigger fast retransmit, skipping the timeout wait
- Flow control (rwnd) **protects the receiver's buffer**
- Congestion control **protects the network itself**
- Three-way handshake **opens a TCP connection**; independent FIN exchanges close it
- QUIC reimplements TCP-like reliability over UDP, trading kernel-level stability for faster handshakes and per-stream loss isolation
`},
  {title: "Study Notes: Network Layer - Data Plane",
slug: "network-layer-data-plane",
date: "2026-09-16",
tags: ["Networking"],
excerpt: "Forwarding vs. routing, router architecture, switching fabrics, queuing and scheduling, IP addressing, DHCP, NAT, and IPv6",
readTime: "10 min",
snippet: `Arriving         DHCP Server 
 Client         (192.168.1.1)
   │                   │
   │── DHCP Discover ─▶│  (broadcast)
   │                   │
   │◀─── DHCP Offer ───│  (offers 192.168.1.42)
   │                   │
   │── DHCP Request ──▶│  (request to use offered address)
   │                   │
   │◀──── DHCP ACK ────│  (confirms)
   │                   │`,
content: `## 1. Network Layer Basics
 
- Runs on every host and router; ferries transport segments between the sending and receiving machines
- Sender wraps each segment in a datagram and passes it to the link layer; receiver unwraps it and hands the segment to TCP or UDP
- Routers read each datagram header and move it from an input port to an output port
- **Encapsulation**: data becomes a segment (with port numbers), then a datagram (with IP addresses), then a frame (with a link header). Segment and datagram stay essentially intact end to end, TTL aside. A frame lasts one **hop** (one link between neighbouring devices), and every router builds a fresh one

## 2. Forwarding and Routing

- **Forwarding**: moving a packet from input port to output port; local, per router action
- **Routing**: choosing the path from source to destination
- **Data plane**: local, hardware, nanosecond scale; **decides how an arriving datagram is forwarded**
- **Control plane**: network wide, in software, millisecond scale; *decides the **end to end route***
  - Traditional: routing algorithms run in every router
  - SDN: separate servers compute decisions on the routers' behalf

## 3. Best Effort Service

- A **service model** lists the promises made about delivery. Per datagram: guaranteed arrival, or arrival within a bound such as 40 msec. Per flow: in order delivery, minimum bandwidth, limited jitter
- The Internet's **best effort** model offers <u>none of these</u>
- Why it still works:
  - Simple, so easy to deploy
  - Ample capacity keeps voice and video usually tolerable
  - Replicated services in datacenters and CDNs sit near users and survive a site failure
  - Elastic applications adapt through congestion control

## 4. Inside a Router
\`\`\`
                      Input Port
┌───────────────┐  ┌───────────────┐  ┌─────────────────────┐   │
│     Line      │  │   Link Layer  │  │                     │   │
│  Termination  │─▶│    Protocol   │─▶│  Lookup, Forwarding │─▶ │  Switching
│   (physical   │  │(e.g.,Ethernet)│  │     & Queueing      │   │    Fabric
│    layer)     │  │               │  │                     │   │
└───────────────┘  └───────────────┘  └─────────────────────┘   │
\`\`\`

- **Decentralized switching**: each input port has its own copy of the forwarding table and does the lookup itself, locally. No central processor is involved per packet
- **Destination based forwarding**: forwards based on destination IP only (traditional)
- **Generalized forwarding**: forwards based on any header fields

## 5. Switching Fabrics
- **Switching rate**: **how quickly packets can move** through the fabric from inputs to outputs, typically expressed as a multiple of a single port's line speed
- **Line rate**: the speed of an individual physical link connected to one port
- Ideal rate for N inputs: **N × Line Rate**
- **Fabric types**:
  - **Via memory**: CPU directs transfers; packet copied into system memory, then out, crossing the system bus twice; Memory bandwidth caps throughput, so suited to small scale only
  - **Via interconnection network**: crossbar and Clos (multistage) switches; **can fragment datagrams into cells, switch them in parallel, and reassemble at the exit**; speeding up and scaling using multiple parallel switching planes (Cisco CRS uses 8 planes, reaching hundreds of Tbps)
- **Longest prefix matching**: when multiple table entries match, <u>pick the most specific (longest) prefix</u>. Implemented via ternary content addressable memories (TCAMs), giving **constant time lookup** regardless of table size (about 1M entries on Cisco Catalyst).

## 6. Queuing
- **Input queuing**: occurs if the fabric is slower than the combined input rate, causing delay and loss
- **Head-of-the-Line (HOL) blocking**: a blocked packet at the front of a queue **stalls every packet behind it**, even ones headed to a free output
- **Output queuing**: occurs if the arrival rate via the fabric exceeds the output link rate, causing delay and loss
- **Buffering** is required when datagrams arrive from the fabric faster than the link transmission rate; datagrams can be lost due to congestion when no buffer space remains
- Buffer sizing rule of thumb (RFC 3439): **RTT (about 250ms) × link capacity C**. Too much buffering causes excess delay and a slow TCP response
- **Drop policies**: tail drop (drop arriving packet); priority based drop
- **Marking**: instead of dropping a packet outright, the router marks a field in its header **to signal that congestion is building**; the receiving endpoint **can then react and slow down before real loss occurs**. 
  - RED (Random Early Detection) decides probabilistically which packets to mark as the queue starts to fill; while 
  - ECN (Explicit Congestion Notification) is the header bit actually used to carry that signal

## 7. Packet Scheduling
Chooses which waiting packet goes out next:
 1. **FCFS / FIFO**: transmit in arrival order
 2. **Priority**: sorted into classes; the highest nonempty priority class is always served first, and FCFS within a class
 3. **Round robin**: classes take turns, one whole packet per nonempty class
 4. **Weighted fair queuing (WFQ)**: weighted round robin; a class receives weight divided by total weight of service, **guaranteeing it minimum bandwidth**

## 8. Internet Protocol (IP)
- The IP protocol defines datagram format, addressing, and packet handling; Internet Control Message Protocol (ICMP) handles error reporting and router signaling
- Datagram header fields: 
  - IP protocol version, header length, type of service, total length
  - Fragmentation fields (identifier, flags, offset)
  - **Time to live (TTL)**: 8 bit coucnter decremented at each hop, drops the packet at zero to guard against endless loops
  - Upper layer protocol: TCP or UDP
  - Header checksum: detects most errors in the header
  - Source and destination addresses, options, payload
 
## 9. IP Addressing
- An IP address is **a 32 bit identifier** tied to an **interface (connection between host/router and physical link)**, not a device Routers typically have multiple interfaces; hosts usually have one or two.
- **Subnet**: a group of interfaces that can communicate directly, with no router in between. An address splits into a subnet portion (shared upper bits within the group) and a host portion (remaining lower bits that pick out one device).
- Address = **subnet portion** (high bits) + **host portion** (low bits)
- **Subnet mask** (for example /26) states how many high order bits mark the subnet portion.
- The **network address (all host bits 0)** and **broadcast address (all host bits 1)** are reserved and not assignable to a device.
- **Classless InterDomain Routing (CIDR)**: subnet portion of any length, written a.b.c.d/x. Example: 200.23.16.0/23 fixes 23 bits, leaves 9 free, so 200.23.17.0 lies in the same block

## 10. Obtaining an IP Address
- Host part: assigned manually **by hard coding**, or **dynamically via** **Dynamic Host Configuration Protocol (DHCP)** ("plug and play")
- DHCP addresses are leased for a period; automatically assigns IP addresses and other network configuration details to devices on a network; renewal typically begins at the halfway point; the DHCP server is often located inside a router
- DHCP exchange has four steps: **discover, offer, request, ack** (discover and offer can be skipped if the host reuses a remembered address, per RFC 2131)
 
\`\`\`
Arriving Client                    DHCP Server (192.168.1.1)
      │                                    │
      │──────── DHCP Discover ────────────▶│  (broadcast: any DHCP server out there?)
      │                                    │
      │◀─────────  DHCP Offer  ────────────│  (offers 192.168.1.42, lifetime 3600s)
      │                                    │
      │──────── DHCP Request ─────────────▶│  (client asks to use offered address)
      │                                    │
      │◀──────────   DHCP ACK   ───────────│  (confirms: address is yours)
      │                                    │
\`\`\`
 
- DHCP can also supply the **first hop router address**, **a DNS server**, and **a network mask** (indicating network vs. host portion of address)
- Unlike hosts which get their address via hard coding or DHCP, a **network itself gets the subnet part of its address through its provider ISP's address space**
 
## 11. Route Aggregation
- An **ISP advertises one aggregated block** (such as a /20) instead of many small ones
- If a customer switches ISPs, the new ISP advertises a more specific route just for that customer's block
- Routers always prefer the **longest, most specific prefix match** when forwarding
- **Internet Corporation for Assigned Names and Numbers (ICANN)** allocates address blocks through **five regional registries** and also manages the DNS root zone and TLD delegation
- The IPv4 pool is exhausted: last block was allocated in 2011. Two responses are **NAT (stretching existing space)** and **IPv6 (far larger space)**

## 12. Network Address Translation (NAT)
- Local network devices **share one public IPv4 address** and are **distinguished externally by port number**
- Private address ranges, never publicly routed (RFC 1918): **10/8, 172.16/12, 192.168/16**
- Mechanism: 
  - Outgoing: source rewritten to **(NAT IP address, new port #)**
  - Pairing **stored in a NAT translation table**
  - Incoming reply: table lookup restores the original internal address and port
- Advantages: 
  - **Only one public address is needed**
  - Internal addresses can change freely
  - ISP can change without renumbering internal devices
  - **Internal devices are unreachable directly from outside** (security gain)
- Drawbacks: 
  - Edits port numbers at a layer 3 device, **breaking the end to end argument**
  - Workaround for address scarcity, which IPv6 solves properly
  - NAT traversal: harder for outside clients to start connections to servers behind it
- Still used widely in homes, institutions, and 4G and 5G networks

## 13. IPv6
- Motivation: IPv4 exhaustion, plus faster processing through a fixed 40 byte header, plus support for per flow treatment
- Adds a **priority field** (identifies priority among datagrams flow), a **flow label** (identifies datagrams in the same flow), and **128 bit source and destination addresses**
- Removes the **checksum**, **in-network fragmentation and reassembly**, and the **options** field (replaced by a next header protocol)
- Over 25 years since introduction and adoption is still incomplete, showing how much harder infrastructure change is than application layer change
`},
  {title: "Study Notes: Operating Systems Fundamentals",
slug: "operating-systems-fundamentals",
date: "2026-09-17",
tags: ["Operating Systems"],
excerpt: "How computer hardware works, and what an operating system does with it",
readTime: "10 min",
snippet: `FETCH    get next instruction
  |
DECODE   work out what it is
  |
EXECUTE  carry it out
  |
  +--> back to FETCH`,
content: `## 1. Defining a computer
- A machine that accepts data, works on it, and returns a result
- **INPUT -> PROCESSING -> OUTPUT**
  - Input: typed text, a tap on a touchscreen, a sensor reading, a downloaded file
  - Processing: calculating, sorting, comparing, converting
  - Output: an image on a display, a saved file, a printed page, a signal to a motor

### Computer categories by purpose
- Personal: the machines people use directly
  - Laptops, desktops, tablets, smartphones
- Shared/heavy-duty: serve many users or crunch huge jobs
  - Rack servers in a data center
  - Supercomputers running weather or physics simulations
- Size and power differ a lot, but each one still follows input -> processing -> output

## 2. Physical Components

### Minimum parts
- **CPU**: the chip that executes instructions
- **Main memory (RAM)**: short-term workspace for whatever is running now
- **Secondary memory**: where files stay when the power is off
- Usual extras:
  - Graphics output (display connection)
  - Network hardware (Ethernet or Wi-Fi)
  - Ports for add-ons: HDMI, Ethernet, SATA, headphone jack

### Other parts
- **Motherboard**
  - Large circuit board that every other part connects to
  - Contains the wiring (buses) between parts
- **Power supply**
  - Turns household AC power into low-voltage DC for the components
- **CPU**
  - Where computing happens
  - Built from registers, a control unit (CU), an arithmetic logic unit (ALU), and on-chip cache
- **RAM**
  - Stores active programs and their data
  - Cleared when the computer shuts down
- ** Graphics card (GPU)**
  - Prepares the picture sent to the diplay
  - Good at massive amounts of parallel math (also used for AI work)
- ** Drive (HDD or SSD)**
  - Permanent home for files and the OS itself
  
### Buses
- **Bus**: a shared set of wires that lets components exchange data
- **System bus**: the main one
  - Connects CPU and RAM
  - Also relays traffic for input/output (I/O) devices such as keyboards and displays

## 3. How the CPU runs programs

### Processor
- One silicon chip
- The **only** component that actually executes program code
- Speaks **machine language** only
- **Registers**: tiny storage slots for the values being used right now
- **Cache**: small, very fast memory on or near the chip that avoids slow trips to RAM

### Instructions
- Each instruction is a tiny step, for example:
  - Load a value from memory into a register
  - Store a register's value back into memory
  - Add or subtract
  - Bitwise AND/OR, shift bits
  - Branch: jump elsewhere if a result is zero
- Big programs have millions of these tiny steps in sequence
- **Instruction set**: the complete menu of operations one CPU design supports
  - Designed by the chip's makers
  - A program built for one instruction set won't run directly on a different one
- **Opcode**: the number that identifies each instruction
| Opcode (hex) | Name | Meaning |
|---|---|---|
| 0x01 | LOAD | Copy a memory value into register A |
| 0x02 | ADD | Add a memory value to register A |
| 0x03 | STORE | Copy register A into memory |
| 0xFF | HALT | Stop |
- \`0x\` means the number is written in hexadecimal (base 16)
- Real CPUs have far more opcodes, but work the same way

### How one instruction gets run
1. **Fetch**: pull the next instruction from RAM into an instruction register on the CPU
2. **Decode**: figure out which operation it is and what data it needs
3. **Execute**: do it
4. Move to the next instruction and repeat, forever

## 4. Where Data Lives
- Instructions can only run from registers, so ideally everything would live there
- Problem: faster memory costs far more per byte, so only a tiny amount is affordable
- Solution: a **hierarchy** of layers, balancing speed, size, and cost
- Rule of thumb: faster -> smaller -> pricier

| Layer | Rough access time | Rough capacity | Persistent? |
|---|---|---|---|
| **Registers** | about 1 ns or less | around 100 bytes | No |
| **Cache** | 1 to 10 ns | tens of KB up to tens of MB | No |
| **RAM** | 50 to 100 ns | 8 to 64 GB | No (volatile) |
| **SSD / HDD** | 0.1 ms (SSD) to 5 to 10 ms (HDD) | 0.25 to 20 TB | Yes |
| **Offline media** (tape, archive discs) | seconds to minutes to retrieve | very large when you add more media | Yes |
 
- **Volatile:** loses its contents without power
- **Offline / tertiary storage:** removable, used for backups and archives

### RAM
- **Random access**: reaching any location costs the same
- Divided into bytes, each with its own **address** (a number identifying its position)
  - The CPU can go straight to any address
- Volatile
- Starting a program copies its instructions from the drive into RAM; the CPU then fetches them from there

### Spinning disks vs. flash drives
- **HDD**
  - Magnetic platters spin; a mechanical arm moves a read/write head across them
  - **Seek delay**: time the arm needs to reach the right spot
  - Data far apart takes longer than data close together
- **SSD**
  - Flash memory chips, no moving parts
  - Same access time anywhere, so no seek delay
- A **controller** (small chip inside the drive) manages how data is read and written
| Aspect | HDD | SSD |
|---|---|---|
| Speed | Slower, mechanical | Much faster |
| Cost per GB | Lower | Higher (gap shrinking) |
| Shock resistance | Weaker (moving parts) | Stronger |
| Noise | Audible spinning/clicking | Silent |
| Write endurance | Not a practical limit | Each flash cell survives only a finite number of rewrites |
 
- Practical choice: SSD for the OS and everyday programs, HDD for cheap bulk storage

## 5. The Role of an Operating System
- **Operating system (OS)**: the software that manages the computer and runs programs on top of the hardware
- Sits between application and hardware
- Chain: **User** -> **Application** -> **OS** -> **Hardware**
  - Apps ask the OS for things (read a file, send data over the network)
  - The OS talks to the hardware
  - Apps normally can't touch hardware directly
- The OS is itself a program running on the same CPU
- Applications are **not** part of the OS

### The kernel
- **Kernel**: the central, most trusted part of the OS
  - Directly manages the CPU, memory, and devices

### The OS as resource manager
- The computer has limited resources
  - RAM, processor time, disk space, open-file references
- Several programs want them at once
- Without a referee: programs overwrite each other's memory, hog the CPU, or crash the system
- The OS therefore:
  - Allocates resources fairly and efficiently
  - Protects programs from one another
  - Keeps some resources for itself

### Processes
- **Process:** a running instance of a program, tracked by the OS
  - Has its own memory, state, and resources
- Several processes can come from the same program (two windows of the same editor)
- The OS keeps a record of every process to schedule and protect them

## 6. How an OS is organized
### User mode vs. Kernel mode
- **User mode**
  - Where ordinary programs run (browser, text editor, media player)
  - Limited to its own memory
  - Must ask the kernel to use hardware or other programs' resources
- **Kernel mode**
  - Where the core OS code runs (scheduler, memory manager, drivers)
  - Unrestricted access to everything

### Why a lean kernel is safer
- Kernel code has full power, so a bug in it can crash the entire system
- Less code in the kernel = fewer places for dangerous bugs
- **Microkernel** approach
  - Kernel keeps only the essentials (basic scheduling, memory, communication)
  - Other services run outside it in user mode, so a failure stays contained
- Trade-off: more communication between parts can cost some speed

### HAL
- Different machines have different chipsets and hardware details
- **HAL:** a thin layer giving the kernel one consistent interface
- Benefit: when hardware changes, only the HAL needs an update; the rest of the OS stays as is

### Drivers: software for individual devices
- **Driver:** software that lets the kernel control one particular device
  - Examples: printer, graphics card, Wi-Fi chip, webcam
- Usually written by the device maker
- Risk: a buggy driver runs in kernel mode and can crash the whole system
- Mitigations:
  - Vendor testing and certification programs
  - Digitally signed drivers
  - Running some drivers in user mode so faults stay contained

## 7. Unix
### Key features
- Multi-user and multitasking
- Each user can start, monitor, and end their own programs without an operator
- Many descendants and look-alikes exist

Unix is a family. Some members are proprietary, some open source, and they don't all share code.

---

## Quick Recap
- Computer: input → processing → output
- Minimum parts: **CPU**, **RAM**, **storage**; connected by **buses**
- CPU runs machine instructions (**opcodes**) in the **fetch-decode-execute** loop
- Memory hierarchy: registers → cache → RAM (volatile) → SSD/HDD → offline media
- **SSD:** flash, silent, fast; **HDD:** spinning, seek delay, cheap per GB
- **OS:** sits between apps and hardware; core is the **kernel**; excludes applications
- OS **manages resources** and **protects** programs from each other
- Batch → time sharing with **preemption**; a **process** is a running program instance
- **User mode** is restricted; **kernel mode** is unrestricted, so keep the kernel small
- **HAL** hides hardware differences; **drivers** run specific devices
- **Unix** is a family with mixed licensing (proprietary, BSD, Linux-like)
`},
  {title: "Study Notes: Processes in OS",
slug: "operating-systems-processes",
date: "2026-09-26",
tags: ["Operating Systems"],
excerpt: "Process states, the PCB, privilege levels, and how the OS hands the CPU from one process to another.",
readTime: "10 min",
snippet: `       Admit           Dispatch            Released
New ──────────► Ready ──────────► Running ──────────► Exit
                 ▲ ▲               │   │
                 │ └──── Timeout ──┘   │
    Event Occurs │                     │ Event Wait
                 │                     │
                 └───── Blocked ◄──────┘`,
content: `## 1. Process Basics
- A process is a program that is currently being executed
- System state is the full picture of that execution at one moment:
  - which stage the program has reached (running, waiting, or ready)
  - what its registers and memory hold
  - which resources it has been given
- A program file sitting on disk has no state. It gains one only after being loaded and started
- Every process has three parts:
  - **Code**: the instructions, laid out in order in memory. Usually marked read only so the program cannot rewrite itself
  - **Data**: the variables, buffers, and other values the instructions work on
  - **Context**: a snapshot of the CPU's live state, made of three pieces
    - registers: tiny, very fast storage slots inside the CPU
    - program counter: the address of the next instruction to run
    - stack pointer: the top of the call stack, which is the record of function calls currently in progress
  - Context is what allows the OS to freeze a process and restart it at exactly the same point
- Creating a process gives the OS a way to follow two things:
  - where the program currently stands
  - which resources it owns (memory, files, devices)
- A few hardware terms come up repeatedly:
  - **Main memory (RAM)**: fast working memory that the CPU reads and writes directly
  - **Disk (secondary storage)**: slower, but it keeps its contents
  - **I/O (input/output)**: any exchange with the world outside the CPU and RAM, such as disk, network, or keyboard activity
  - **Core**: one independent processing unit inside a CPU. A CPU with several cores can run several things at the same instant

## 2. Process Records
- The Process Control Block (PCB) is the single record holding everything the OS needs to manage and resume a process
- **Identifiers**
  - Process ID (PID): a number unique among running processes. A new PID is issued on every launch, so restarting a program gives it a different one. Classic designs use 16 bits, though the width varies by OS
  - Parent Process ID (PPID): the PID of the process that created this one
    - almost every process has a parent
    - the exception is the first process started at boot (often called init, PID 1)
    - if a parent exits before its children, init normally adopts the orphans so they keep a valid parent
  - User ID (UID): the account that owns the process
    - when a process touches a protected resource such as a file, the OS compares the UID with that resource's access settings
    - the PID plays no part in permissions, because it labels one particular run, not a person
- **Saved registers**: copies of the CPU's register values
  - meaningful only while the process is not running
  - during execution, the live values sit in the CPU and the PCB copy is stale
- **Stack pointers**: where the process's call stack currently ends
- **Scheduling details**: information used by the scheduler, the part of the OS that picks which process gets the CPU next
- **Linkages**: connections to related processes, such as parent and child
- **Inter process communication (IPC) data**: channels for exchanging information with other processes
- **Resource tables**
  - memory tables: describe how the process's memory is organized
    - closely tied to paging, a scheme that cuts memory into equal sized blocks called pages
    - pages can be placed anywhere in RAM or on disk, so no single continuous region is needed
  - I/O tables: list the devices the process is permitted to use
  - file tables: list the files the process is permitted to use
- **Stack**: the chain of function calls in progress right now

## 3. CPU Privilege Levels
- CPUs run code at different privilege levels so that faulty or hostile programs cannot damage the whole system
- **Kernel mode**
  - complete control over the machine
  - the kernel, the core of the OS, runs here
  - any instruction may be executed
- **User mode**
  - where ordinary applications run
  - no direct contact with hardware. A program cannot command the disk controller or network card itself
  - some CPU instructions are off limits
  - no access to memory belonging to anyone else, so one process cannot read or corrupt another's memory
- A system call is how a user mode program asks the OS to do something on its behalf, such as reading a file
- The Program Status Word (PSW) register stores one or more bits identifying the current privilege level
- The two directions of switching are not symmetric:
  - kernel to user is easy: the OS simply lowers the privilege level when handing the CPU to an application
  - user to kernel is never a program's choice: the hardware forces it automatically when certain events occur

## 4. Process States
- A state is a condition in which a process is expected to spend a meaningful stretch of time
- Five states describe the basic life of a process:
 
\`\`\`
                 Admit           Dispatch            Released
          New ──────────► Ready ──────────► Running ──────────► Exit
                           ▲ ▲               │   │
                           │ └──── Timeout ──┘   │
              Event Occurs │                     │ Event Wait
                           │                     │
                           └───── Blocked ◄──────┘
\`\`\`
- **New**: still being set up, cannot run yet
- **Ready**: fully loaded and waiting for a turn on the CPU
- **Running**: executing on the CPU right now
- **Blocked**: asked for something slow, such as I/O, and has stepped aside until it finishes
- **Exit**: finished. A child process that exits leaves its return value with the OS until the parent collects it
- The arrows between states are triggered by specific events:
  - **Admit**: New to Ready
  - **Dispatch**: Ready to Running, chosen by the scheduler
  - **Timeout**: Running to Ready. The process used up its time slice, its allotted stretch of CPU time, and rejoins the line
  - **Event Wait**: Running to Blocked
  - **Event Occurs**: Blocked to Ready, once the awaited event has completed
  - **Released**: Running to Exit

## 5. Moving Processes to Disk
- Suspension means copying an entire process out of RAM onto disk, to be brought back later and resumed from the same point
- The point is to make room in RAM for other work
- The process itself cannot tell that it was suspended
- The choice of what to move is governed by a **medium term scheduling algorithm**
  - medium term scheduling decides which processes move out of RAM to disk, and which suspended ones return, so that memory demand stays balanced
  - it sits between long term scheduling (which decides what new work the system accepts at all) and short term scheduling (which picks the next process to run on the CPU)
- Typical reasons to suspend:
  - inspecting a program while debugging it
  - reclaiming memory
  - a process that expects a very long wait
- Suspension adds two states:
  - **Ready/Suspend**: could run, but currently lives on disk
  - **Blocked/Suspended**: still waiting on something, and its image sits on disk as well
- It also adds two transitions: **Suspend** moves a process into its disk resident twin, and **Activate** brings it back into RAM
- The full set of new connections:
  - New ──Admit──► Ready/Suspend (accepted straight to disk when RAM has no room)
  - Ready ──Suspend──► Ready/Suspend
  - Ready/Suspend ──Activate──► Ready
  - Blocked ──Suspend──► Blocked/Suspended
  - Blocked/Suspended ──Activate──► Blocked
  - Blocked/Suspended ──Event Occurs──► Ready/Suspend (the event finished while the process was on disk, so it becomes ready but stays on disk until activated)
 
## 6. Changing the Running Process
- Control moves from a user program into the kernel in three situations:
  - **Interrupt**: a hardware signal announcing that a device needs attention from the OS. Its source is something other than the running process
  - **Trap**: an event raised by the running instruction itself that needs OS support
      - examples: dividing by zero, or touching a page that is not in RAM (a page fault)
      - the name describes the mechanism: the hardware catches the event while running the instruction and redirects control to an OS handler, much like a trap door
      - covers genuine errors the CPU cannot resolve alone, and also deliberate requests, since many architectures implement system calls with a special trap instruction
  - **Blocking system call**: the process explicitly requests something from the OS, such as reading a file. The process often ends up Blocked
- Once the kernel decides to change which process runs, a typical switch follows six steps:
  1. Save the current context (registers, program counter, and so on) into the outgoing process's PCB
  2. Record usage numbers, for instance how long the process held the CPU, for later scheduling choices and reporting
  3. Place the outgoing PCB on the queue matching its new state (Ready, Blocked, Exit, and so on)
  4. Pick the next process to run
  5. Adjust memory management, for example the page tables, so addresses now resolve to the incoming process's memory
  6. Restore the incoming process's context by loading the register values saved in its PCB into the CPU
- A worked case: a text editor (A) is running and a music player (B) is waiting
  - a timer interrupt signals that A's time slice has ended
  - the OS copies A's live registers into A's PCB, records A's CPU time, and puts A at the back of the Ready queue
  - the scheduler chooses B, the memory mappings switch to B's, and B's saved registers are loaded into the CPU
  - the CPU now executes B, starting at exactly the instruction where B was last stopped
- The CPU can only be one process at a time. Switching is freezing one process into its PCB and thawing another out of its own, fast enough to look simultaneous
- With several cores running processes at once, switches occur far more often and the cores must stay in step with each other
 `},
 {title: "Study Notes: Threads in OS",
slug: "operating-systems-threads",
date: "2026-09-26",
tags: ["Operating Systems"],
excerpt: "Threads, concurrency versus parallelism, thread scheduling, and priority inversion.",
readTime: "10 min",
snippet: `Concurrency (multiple queues, one resource): 
  ●  ●  ● ─┐
            ├──► [ Resource ]
  ●  ●  ● ─┘
 
Parallelism (multiple queues, multiple resources):
  ●  ●  ● ──────► [ Resource A ]
 
  ●  ●  ● ──────► [ Resource B ]`,
content: `## 1. Thread Basics
- A thread is an independent path of execution inside a process
  - it owns only its own program counter, stack, and register values
  - threads in the same process share that process's memory and other resources automatically
  - separate processes each keep private memory and files, and cannot see one another's data without deliberate effort
- Threads exist because owning resources and running code are two separate jobs:
  - **process**: holds the resources (memory, open files, devices) and makes them available to its threads. It no longer runs anything itself
  - **threads**: do the running, meaning they are scheduled and execute instructions. One process may hold many of them
- What lives where:
  - **Process Control Block** keeps what belongs to the process as a whole
    - the memory the process has been given
    - the files the process has open
    - links to related processes
  - **Thread Control Block** keeps what belongs to one thread
    - its context, meaning its register values
    - its own call stack, with local variables included
    - permission to use anything the parent process owns
- Only three states apply to threads: Ready, Running, and Blocked
  - no New or Exit state of their own
  - suspension applies to whole processes, not to individual threads

**Does a process stay meaningful once every one of its threads is gone?** Its resources would remain allocated, yet nothing would be executing.

## 2. Benefits of Threads
- Multithreading: structuring one process to run several threads, so it can progress on multiple things at once instead of working through everything in one strict sequence
- Common motivations:
  - **Foreground and background work**: a responsive part such as the interface keeps running on one thread while slow work proceeds on another
  - **Asynchronous work**: a slow operation like a network request runs on its own thread, and the rest of the program carries on without pausing
  - **Synchronous work**: a task made of ordered stages can be divided among threads that each handle a stage, keeping the order while improving throughput
  - **Occasional tasks**: something that runs rarely, like a periodic cleanup, gets a light thread instead of the overhead of a whole process
  - **Faster responsiveness**: parts such as content loading proceed alongside the parts a person is actively using
  - **Modular design**: several independent pieces, each on its own thread, can be easier to reason about than one long sequential block
 
## 3. Concurrency and Parallelism
- **Concurrency**: several lines of work make progress during the same period, but all depend on one shared resource and take turns using it
- **Parallelism**: several lines of work genuinely run at the same instant, because each has a resource of its own, such as a separate CPU core
\`\`\`
Concurrency (multiple queues, one resource):
  ●  ●  ● ─┐
            ├──► [ Resource ]
  ●  ●  ● ─┘
 
Parallelism (multiple queues, multiple resources):
  ●  ●  ● ──────► [ Resource A ]
 
  ●  ●  ● ──────► [ Resource B ]
\`\`\`
 
- Concurrency can exist without parallelism
- The costs of using many threads:
  - coordinating access to shared resources under concurrency is where much of the complexity and risk originates
  - creating more threads than needed adds confusion

## 4. Scheduling Threads
- Where thread scheduling happens depends on the kind of threads in use
- **Kernel level threads** (managed by the OS)
  - the kernel scheduler deals with threads directly
  - its ready queue holds individual threads, not whole processes, so each decision selects one specific thread
  - it follows a policy such as arrival order, shortest expected duration, taking turns, or ranking by priority
  - **the kernel chooses which thread runs**
  - if a thread blocks, the kernel can simply run another one, even from the same process
- **User level threads** (managed inside the program)
  - the kernel knows only about the process and gives it a share of CPU time
  - within that share, a thread library, which is ordinary code inside the program that manages its own threads, picks which thread runs
  - **the process chooses which of its own threads runs**
  - the kernel cannot see the individual threads, so if one blocks, the whole process looks blocked even when other threads are ready
- The words "kernel" and "user" here describe which layer owns the scheduling decision. They are unrelated to kernel mode and user mode, which describe CPU privilege levels
- Many systems let programmers attach priorities to threads, so the highest priority ready thread is chosen first
- Two hazards come with priorities:
  - **Starvation**: a lower ranked thread or process is never given the CPU, because higher ranked ones keep showing up ready
  - **Priority inversion**: a task that should win on priority ends up held back by a lower priority one. The next section shows a real case
  `},
  {title: 'Is a "Strong" Password Actually Safe?',
slug: "is-a-strong-password-actually-safe",
date: "2026-10-06",
tags: ["Python", "Cryptography", "Projects", "Security"],
excerpt: "I'm building a Python tool that combines password entropy with real breach data, then testing whether entropy predicts compromise.",
readTime: "5 min",
content:`As I worked on my [XOR encryption tool](https://n0as-ark.github.io/logbook/blog/xor-cipher-excel-password-intro), I was reminded that encryption is only as strong as its key. In everyday life, that key is usually a password, so the XOR project left me curious about the part most people actually deal with: the *password itself*. 

We constantly run into password rules that require a certain length, a capital letter, a number, and a special character, and I initially thought that this kind of complexity would make a password strong enough to withstand cyber attacks. It is true that complex passwords are harder to brute force; however, I wanted to check whether the passwords we consider strong are actually strong. 

## What I'll be building

So I'm building a small command-line Python tool to look into this, which I'm calling the **Credential Risk Analyzer**. It will evaluate a password using two measures, 1) **entropy** and 2) **whether that exact password has appeared in a known data breach**, and combine them into a single risk score out of 100.

For context, entropy is a number that indicates how big the search space would be if someone had to guess the password from scratch, based on its <u>length</u> and what <u>kinds of characters</u> it uses. The second measure, the breach check, uses the **\`Pwned Passwords API\`** to see whether the exact password shows up in the known data breaches collected by the *Have I Been Pwned* website.
The interesting part about these measures is that they account for different scenarios. While entropy assumes the attacker is guessing the password blindly, the breach check accounts for the scenario where the password is already in a leaked list and the attacker doesn't have to guess at all. I'll have to find out whether using both measures together is helpful as I work on this project, but for now, I suspect the two numbers will disagree more often than the strength meters, which rely on the complexity rules mentioned above, would suggest.

## Why complexity alone may not be enough

Interestingly, those complexity rules have been questioned by others before. The *Digital Identity Guidelines* (*SP 800-63B-4, July 2025*), written by the National Institute of Standards and Technology (**NIST**) for the services that verify passwords, mention that these services shall not impose composition rules such as requiring a mix of character types. They also mention that these services must check new passwords against a blocklist, which can include passwords from past breaches, much like the breach check I’m trying to build (Sec. 3.1.1.1 and 3.1.1.2). Appendix A.1 explains the reasoning behind the first point: analyses of breached password databases show that these rules help less than people expected.
This matters for my project because the entropy formula alone gives more points to passwords with more kinds of characters, which is exactly what those complexity rules ask for. For example, \`P@ssw0rd\` scores higher than \`password\` just because it mixes in a capital letter, a symbol, and a number, even though both are very common passwords that attackers try early. I want to see what happens when I put entropy and breach data side by side.

## What I want to test

My guess is that entropy will turn out to be a poor predictor of whether a password has been breached. At least from my experience, I tend to pick passwords that I can remember easily rather than picking them at random. A password built from a word, a season, a year, and a symbol on the end could score well on entropy while being easy for attackers to guess. To test this, I will run a few hundred passwords through the tool: some from public lists of common passwords, some I write myself in that pattern style, and some random ones I generate as a control. Then I'll group them by entropy and see what share of each group has been breached.

If the high-entropy passwords are rarely breached, I was wrong, and I'll say that. The sample is one I'm putting together myself, so it won't represent how everyone picks passwords, and I'll try to be clear about that too.

There's a lot I don't know yet, including whether the scoring thresholds I pick will make sense. I'll write about that as I find out.

## References

Temoshok, D., Fenton, J. L., Choong, Y. Y., Lefkovitz, N., Regenscheid, A., Galluzzo, R., & Richer, J. P. (2025). *Digital identity guidelines: Authentication and authenticator management* (NIST Special Publication 800-63B-4). National Institute of Standards and Technology. [Link](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-63B-4.pdf)

> → **Next up:** [How Password Entropy Works (and Where It Misleads)](https://n0as-ark.github.io/logbook/blog/how-password-entropy-works)`
 },
  {title: 'How Password Entropy Works (and Where It Misleads)',
slug: "how-password-entropy-works",
date: "2026-10-09",
tags: ["Python", "Cryptography", "Projects", "Security"],
excerpt: "How I calculate password entropy in Python, and what I noticed when a few common passwords scored higher than I expected.",
readTime: "7 min",
snippet: `def calculate_entropy(password: str) -> float:
    pool_size = get_pool_size(password)
    if pool_size == 0:
        return 0.0
    return len(password) * math.log2(pool_size)

round(calculate_entropy("password"), 1)   # 37.6
round(calculate_entropy("P@ssw0rd"), 1)   # 49.8`,
content:`As mentioned in my [previous post](https://n0as-ark.github.io/logbook/blog/is-a-strong-password-actually-safe), the Credential Risk Analyzer I'm building will evaluate a password using two measures: entropy and whether that password has appeared in a known data breach. This post covers the entropy part in particular, including how I calculate it and where I notice the number can be misleading.

## The formula
The entropy here is a number, measured in bits, that indicates how big the search space would be if someone had to guess the password from scratch. 
The formula I'm using is:

\`entropy = password length x log2(pool size)\`, 

where the pool size is the number of different characters each position in the password could hold.

The pool size depends on which types of characters the password uses as below:
| Character Type | Pool Size | Characters |
|---|---|---|
| Lowercase | 26 | From a to z |
| Uppercase | 26 | From A to Z|
| Digit | 10 | From 0 to 9 |
| Special | 13 | ! @ # $ % ^ & * - _ + = ? |
For example, a password with only lowercase letters has a pool of 26 whereas a password with all four types has 75.

**Note**: for this project, I limited the special characters to \`! @ # $ % ^ & * - _ + = ?\` because many password rules only allow a limited set of special characters, and these are the ones that most commonly appear on those lists. Because of this simplification, any other symbols, such as a period or a parenthesis, don't add to the pool, though they still counts toward the password length. A real attacker's character set could be bigger than mine, so the scores here are estimates, not exact numbers.

An easier way to think about the entropy is that it measures how many yes/no questions an attacker would need to ask to guess a password, with each question counting as **one bit**. As mentioned above, the pool size is the number of possible characters each position in the password could be, and \`log2(pool_size)\` turns that into the number of questions needed to guess one character, which is how many times the pool can be cut in half before only one option is left. That value is then multiplied by \`length\` to account for every character in the password.

Here is how the entropy calculation can be done in Python:

\`\`\`python
import math

def calculate_entropy(password: str) -> float:
    """Estimate entropy in bits: length x log2(pool_size)."""
    pool_size = get_pool_size(password)
    if pool_size == 0:    # empty password ""
        return 0.0
    return len(password) * math.log2(pool_size)
\`\`\`

The \`get_pool_size\` function is a helper that checks which types of characters the password contains and adds up their pool sizes. *The full code is in the *[repo](https://github.com/n0as-ark/credential-risk-analyzer/blob/main/src/entropy.py)*.

## Output
Here is the output for some examples using \`password\` and \`P@ssw0rd\`:
\`\`\`python
>>> round(calculate_entropy("password"), 1)
37.6
>>> round(calculate_entropy("P@ssw0rd"), 1)
49.8
\`\`\`

The two examples have the same length but the second one scores higher than the first one. This is because the second password contains a capital letter, a digit, and a special character, which raises the pool to 75.
However, both are very common passwords, and the formula alone can't really tell this because it only looks at the length and character types.

While the previous example shows how character types can raise the score, length can have a similar effect. When I tried repeating the same word twice, the score doubled:
\`\`\`python
>>> round(calculate_entropy("passwordpassword"), 1)
75.2
\`\`\`
As the output shows, \`passwordpassword\` scores exactly double \`password\`, even though the second half is simply a repetition of the first half, adding nothing for an attacker to guess. This shows that the formula can reward length even when the extra characters are only a repeat of what is already there.

## Shannon Entropy
Because of the above observation, I wanted another measure that takes the repetition of characters into account when computing scores, which led me to Shannon entropy. 
Unlike the previous formula which looks at how large the pool is, Shannon entropy looks at how repetitive the characters in a particular string are:
\` Shannon entropy = -Σ { p(c) x log2(p(c)) for each unique character c } \`
Here, \`p(c)\` is the probability of character \`c\`, estimated by how often it appears in the password, and the sum runs over each unique character in the password.

For example, the pool-based formula scores at **47.0 bits** with \`aaaaaaaaaa\`, whereas Shannon entropy scores it at 0.0. The pool-based version only sees 10 lowercase letters and assumes they were chosen at random, while Shannon sees a single character repeated. At least for this example, Shannon entropy appears to be the more sensible measure.

However, Shannon entropy also has its own blind spot:
\`\`\`python
>>> round(calculate_shannon_entropy("password"), 1)
22.0
>>> round(calculate_shannon_entropy("P@ssw0rd"), 1)
22.0
\`\`\`
As the output shows, Shannon entropy scores \`password\` and \`P@ssw0rd\` identically at 22.0 bits. This happens because in both cases only one character, \`s\`, repeats, and it doesn't take into account that one of them uses more types of characters.

The implementation for \`calculate_shannon_entropy\` is in the *[repo](https://github.com/n0as-ark/credential-risk-analyzer/blob/main/src/entropy.py)*.

## Wrapping up
Looking at the two measures side by side, neither of them is enough on its own, sice each seems to miss something. 
The pool-based formula tells how a password would hold up against blind guessing if it were chosen at random, and Shannon entropy shows how repetitive the string is. However, neither of them can tell whether a password is just a common word with a few swaps , like \`P@ssw0rd\`, which I suspect is something attackers try early. In other words, a password can score fairly well on both and still be easy to guess. That is the gap I want the breach check to cover, and I'll look into it in the next post.

> → **Next up:** [How "Have I Been Pwned" Checks Passwords Without Seeing Them](https://n0as-ark.github.io/logbook/blog/checking-passwords-without-revealing-them)
`},
  {title: 'How "Have I Been Pwned" Checks Passwords Without Seeing Them',
slug: "checking-passwords-without-revealing-them",
date: "2026-10-11",
tags: ["Python", "Cryptography", "Projects", "Security"],
excerpt: "How my Credential Analyzer checks whether a password has appeared in a data breach without ever sending the password anywhere, using the Have I Been Pwned API and k-anonymity.",
readTime: "10 min",
snippet: `hashed = hash_password("password")
prefix, suffix = hashed[:5], hashed[5:]

# prefix -> "5BAA6"  (sent to the API)
# suffix -> "1E4C9B93F3F0682250B6CF8331B7EE68FD8"  (stays on this machine)`,
content:`As mentioned in the [previous post](https://n0as-ark.github.io/logbook/blog/how-password-entropy-works), the Credential Risk Analyzer I'm building evaluates a password using two measures, **entropy** and **breach data**. Entropy was the first half, and this post covers the second half, which is how the tool checks whether a password has appeared in a known data breach without sending the password to anyone.

## Checking without revealing

Since the tool is meant to evaluate passwords, sending them to a third party in order to check them would be a strange design. The **Pwned Passwords API** from [*Have I Been Pwned*](https://haveibeenpwned.com/Passwords) gets around this with a technique called k-anonymity, which means the service never learns which password I'm asking about.

## How the check works

The first step is to hash the password with SHA-1, which turns it into a 40-character string. For example, the SHA-1 has of \`password\` is:

\`\`\`
5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8
\`\`\`

The tool then splits this hash into two parts: the first 5 characters (the prefix, \`5BAA6\`) and the remaining 35 (the suffix). Only the prefix is sent to the API:
\`\`\`
https://api.pwnedpasswords.com/range/5BAA6
\`\`\`

In response, the API sends back a list of every hash suffix in its database that begins with that prefix, along with the number of times each one has shown up in breaches. Since many different hashes share the same 5-character prefix, the list is long and the server can't tell which one is mine. That part is left to my tool, which looks through the list for my suffix on my own computer. If the suffix is there, the password has appeared in a breach and the count tells me how many times, and if it isn't, the count is 0.

It's a short way of saying that I ask for a whole shelf of possible matches instead of one book, and look through the shelf myself. The prefix does narrow down the possibilities a little, but it doesn't identify my password, and neither the password nor the full hash ever leaves my computer.

**One note on SHA-1**: since it turns any input into a fixed-length hash, there is only a limited number of hash values available. Because of this, some different inputs inevitably end up with the same hash, which is called a <u>*collision*</u>. In security, that is a problem because two different passwords sharing the same hash would both be accepted as the right one. Researchers have also shown that SHA-1 collisions can be created on purpose ([The first collision for full SHA-1](https://link.springer.com/chapter/10.1007/978-3-319-63688-7_19)), which is why SHA-1 is considered broken for security uses. However, this doesn't matter much for this project, because the API requires SHA-1 and I'm only using it as a lookup fingerprint, not to protect anything. An accidental collision between two ordinary passwords is extremely unlikely, so I can treat a matching suffix as the same password.

## The code

Here is the full function that does the check:
\`\`\`python
def check_breach(password: str, timeout: int = 5) -> int:
    """Return how many times a password appears in known breaches (0 if none).

    Raises requests.RequestException if the API can't be reached or returns
    an error status; handling that is up to the caller.
    """
    hashed = hash_password(password)
    # only the 5-character prefix is sent
    prefix, suffix = hashed[:5], hashed[5:]

    response = requests.get(
        API_URL + prefix,
        headers={"User-Agent": USER_AGENT},
        timeout=timeout,
    )
    
    response.raise_for_status()  # raise an error on a bad status

    # look for our suffix from the response
    for line in response.text.splitlines():
        line_suffix, count = line.split(":")
        if line_suffix == suffix:
            return int(count)

    # not in the results, so no known breach
    return 0
\`\`\`

The \`hash_password\` helper and the rest of the code are in the [repo](https://github.com/n0as-ark/credential-risk-analyzer/blob/main/src/breach_check.py). The API is free and needs no key, according to the [Have I Been Pwned documentation](https://haveibeenpwned.com/API/v3), so the tool works without an account.

## Two kinds of failure

One design choice I made is that the function doesn't catch errors. If the request fails because of no internet, a timeout, or an error from the API, the exception is passed to whoever called the function. The reason is that "the API told us this password is not breached" and "we couldn't ask the API" are very different answers, and if the function returned 0 when something went wrong, a user without a connection would be told their password isn't breached. I'd rather leave the decision about what to do with a failed request to the command-line interface, which I haven't written yet.

## The output

I tried the function on \`password\` first, since it is probably the most well-known weak password, and compared its breach count with its entropy:

\`\`\`python
>>> check_breach("password")
52372427
>>> round(calculate_entropy("password"), 1)
37.6
\`\`\`

\`password\` showed up more than 52 million times in the breach data at the time I ran it (the count can change as new breaches are added), and its entropy is only 37.6 bits, so for this password the two measures agree that it's weak.

I also tried a longer password built the way many people build theirs, with a word, a few letter-to-symbol swaps, a year, and some symbols on the end:

\`\`\`python
>>> check_breach("R@nd0mP@ssw0rd!2026:)")
0
>>> round(calculate_entropy("R@nd0mP@ssw0rd!2026:)"), 1)
130.8
\`\`\`

The breach check returned 0 and my entropy function gave this password about 130.8 bits, which is a very high score. Both numbers make it look strong, but 0 only means this exact string hasn't appeared in the known breaches, not that it's safe. It follows a pattern that I suspect attackers try, so I can't call it strong, and this is the kind of password I want to test more of in the next post.

## Combining entropy and breach data into one score

Now that the tool has both measures, it needs a rule for turning them into a single risk score. The score I came up with stays <u>between 10 and 100</u>, where higher means riskier. If a password has appeared in a breach, its score starts at 80 and goes up by 4 points for every factor of ten in the breach count, up to a maximum of 100. If it hasn't, the score depends only on entropy: it is 10 at 80 bits or more and increases in a straight line as entropy drops, reaching 70 at 0 bits. Scores below 30 are labelled **LOW**, 30 to 59 **MEDIUM**, and 60 and above **HIGH**.

The point of the two ranges is that a breach match always beats entropy. The lowest breached score (80) is higher than the highest score without a breach (70), so a breached password is **HIGH** no matter how strong its entropy looks. Without a breach, more entropy means less risk. The score never drops below 10, because as the second example above showed, not finding a password in a breach doesn't mean it's safe. The numbers themselves are my own choices, not a standard, and the 80-bit cap in particular is arbitrary, so I want to revisit it once I've tested more passwords.

Here is the function that calculates the score:

\`\`\`python
def calculate_risk_score(entropy_bits: float, breach_count: int) -> float:
    """Return a risk score from 10 to 100 (higher = riskier)."""
    if breach_count > 0:
        # A breach match starts at 80 and adds 4 points per factor of ten
        risk_score = 80
        remainder = breach_count
        while remainder >= 10:
            risk_score += 4
            remainder = remainder // 10
        if risk_score > 100:
            risk_score = 100
    else:
        # No breach: 70 at 0 bits, falling to 10 at 80 bits or more
        risk_score = 10 + 60 * (1 - min(entropy_bits, 80) / 80)

    return risk_score
\`\`\`

For the two passwords from the results above, \`password\` gets a score of 100, which is **HIGH**, and \`R@nd0mP@ssw0rd!2026:)\` gets 10, which is **LOW**. The second result is the one I'm not comfortable with. **LOW** here only means that the password has no known breach and a high entropy score, and I've already said I can't call it strong, so I'll have to be careful with how the command-line output words it, since **LOW** shouldn't read as "safe". Also, **HIGH** isn't only for breached passwords, since one with no breach match and about 13 bits of entropy or less lands there too.

**Note on which entropy the score uses**: I went with the pool-based entropy and not Shannon entropy, mainly because Shannon entropy is capped by the password's length. For example, an 8-character password can't go above 24 bits even if every character is different, so even a random one could never get a low risk score on this scale. It also ignores which kinds of characters are used, which is why \`password\` and \`P@ssw0rd\` both scored 22.0 in the previous post. The downside is that the pool-based formula can't see repetition, so a password like \`aaaaaaaaaa\` still scores 47.0 bits and lands in the middle of the scale. I may use Shannon entropy as an extra warning for repetitive passwords instead of part of the score.

## Wrapping up

The tool can now check a password against known breaches without sending the password anywhere, and combine that with its entropy into a single risk score, with a breach match always overriding entropy. The result for \`R@nd0mP@ssw0rd!2026:)\` is a good reminder of what the score can't do, since a password can have no known breach and a high entropy number and still follow a pattern that is easy to guess. What I want to find out next is how often that happens, so the next step is to build the command-line interface and run a larger set of passwords through the tool.

> → **Next up:** [Same Entropy, Different Exposure: Testing My Credential Risk Analyzer](https://n0as-ark.github.io/logbook/blog/same-entropy-different-exposure)

## Refernces
Stevens, M., Bursztein, E., Karpman, P., Albertini, A., & Markov, Y. (2017). The first collision for full SHA-1. In J. Katz & H. Shacham (Eds.), *Advances in cryptology – CRYPTO 2017* (Lecture Notes in Computer Science, Vol. 10401). Springer. [Link](https://doi.org/10.1007/978-3-319-63688-7_19)
`
  },
  {title: 'Same Entropy, Different Exposure: Testing My Credential Risk Analyzer',
slug: "same-entropy-different-exposure",
date: "2026-10-15",
tags: ["Python", "Cryptography", "Projects", "Security"],
excerpt: "I ran 354 common, pattern-based, and random passwords through my Credential Risk Analyzer to see how well entropy reflects real breach exposure, and where it falls short.",
readTime: "7 min",
snippet: `common   125/125 breached
pattern    6/119 breached
random     0/110 breached`,
content:`In the first post for this project, I had a question about whether a "strong" password is actually safe, and the rest of the series has been about building a tool to help me find out. The tool now measures a password's entropy, checks whether it has appeared in a known data breach, and combines the two into a risk score, as described in the [previous post](https://n0as-ark.github.io/logbook/blog/checking-passwords-without-revealing-them). This post covers what happened when I ran a few hundred passwords through it.

## How I tested it

I split the passwords into three groups, chosen to cover the cases I was most curious about. The first group is **common passwords**, the kind that show up on lists of the most widely used passwords, such as \`password\`, \`qwerty\`, and \`letmein\`, and there are 125 of them. The second group is **pattern-based passwords**, which follow the way many people build theirs: a word, a few letter-to-symbol swaps, a year or number, and a symbol at the end, like the \`R@nd0mP@ssw0rd!2026:)\` example from the previous post, and there are 119 of these. The third group is **random passwords**, 110 in total, generated with Python's *secrets* module from the same 75-character pool that my entropy formula uses, with lengths from 8 to 24 characters. The code for the random password generator can be found in the [repository](https://github.com/n0as-ark/credential-risk-analyzer/tree/main/src/passwords).

Each password went through the command-line tool, which recorded its entropy, its breach count, and the resulting risk score and label. For example, this is the command I used for the common passwords:

### Analyze every password in the file and save the results as a CSV
\`\`\`
python -m src.main --file passwords/common_passwords.txt --output results/common_passwords_results.csv
\`\`\`

I ran the same command for the other two files.
A few notes: the breach counts are from the time I ran them and can change as new breaches are added, and the groups are also a small sample, so the results show how the tool behaves on these examples and not how passwords behave in general. I'll come back to that near the end.

## Results by group

| Group | Total # of Passwords | # of Passwords Found in a Breach | Average Entropy | LOW / MEDIUM / HIGH |
|---|---|---|---|---|
| Common | 125 | 125 (100%) | 32.6 bits | 0 / 0 / 125 |
| Pattern-based | 119 | 6 (5.0%) | 81.8 bits | 110 / 3 / 6 |
| Random | 110 | 0 (0%) | 94.2 bits | 96 / 14 / 0 |

The common passwords behaved as expected. All 125 were found in breach data and labelled HIGH, and their entropy averaged 32.6 bits. The random passwords were at the other end, since none of the 110 were found in a breach and their entropy averaged 94.2 bits. The pattern-based group is the more interesting one. Its average entropy of 81.8 bits is much closer to the random group than to the common one, yet 6 of its 119 passwords were found in breaches.

## Entropy and breaches by band

I also grouped all 354 passwords by entropy, ignoring which group they came from:

| Entropy | Passwords | Found in a breach |
|---|---|---|
| Under 40 bits | 93 | 93 |
| 40 up to 60 bits | 53 | 33 |
| 60 up to 80 bits | 89 | 5 |
| 80 bits or more | 119 | 0 |

Looking at this table alone, entropy seems to predict breach exposure very well, since every password under 40 bits was breached and none above 80 were. I think this mostly reflects how I built the groups, though, because every password in the lowest band comes from the common group. The table is partly showing the difference between common passwords and everything else.

A fairer comparison is the 40 to 80 bit range, where the pattern-based and random passwords overlap. In that range, 6 of 68 pattern-based passwords (about 9%) were found in breaches, while none of the 42 random ones were. Passwords with similar entropy had different exposure, so entropy by itself didn't separate them.

## What the breach check caught

The six pattern-based passwords found in breaches were \`mast3r1!\`, \`Admin2001$\`, \`Cherry2012?\`, \`Qwerty2020_\`, \`Winter2004-\`, and \`Winter2016#\`. Most of them are a very common word followed by a year, which fits the idea that the simplest versions of this pattern do get used and exposed. Their breach counts were also small, between 1 and 82, while the lowest count in the common group was 36,640. These look like passwords that a few people happened to choose and not ones that are widely used.

For these six, the scoring rule worked the way I wanted. A breach match overrode the entropy and pushed each of them to 80 or above, even though entropy alone would have rated several of them as fairly strong (\`Winter2016#\` has 68.5 bits, which on its own would have given it a risk score of about 18.6, or \`LOW\`).

## Where the score misleads

The other 113 pattern-based passwords had no breach match, so their scores depended only on entropy, and 110 of them were labelled \`LOW\`. The average risk score was 18.8 for the pattern-based group and 15.1 for the random group. That is a small gap, so the tool treats a word with a year and a symbol almost the same as a randomly generated password.

A second result I didn't expect was the opposite case. Fourteen of the random passwords were labelled \`MEDIUM\`, and all of them were the 8-character ones, which have about 49.8 bits of entropy and a score of 32.6. Meanwhile, most of the longer pattern-based passwords scored \`LOW\`, so the tool rates a short but truly random password as riskier than a longer one built from a predictable pattern. This happens because the formula only counts a password's length and the types of characters in it. It can't tell whether those characters were chosen at random or follow a pattern, so a longer password tends to score higher. In other words, entropy describes how a password could have been generated, not how it actually was.

## What I can and can't conclude

There are several limits on these results. I created all three groups, so the pattern-based group reflects my own idea of a common pattern, and real passwords are probably messier. The groups are also different sizes, and the percentages in the band table depend on how many passwords of each kind I included. The breach check only tells me whether a password appears in the Have I Been Pwned data, and **a count of 0 means it wasn't found, not that it's safe**.

I also didn't test how fast any of these passwords could be guessed, so I can't say whether the pattern-based ones would hold up against an attacker who tries common words with years and symbols, which is what I suspected in the previous post. All I can say is that the breach data rarely contained them.

## Wrapping up

When I started this project, I wanted to know whether a password that passes the usual strength rules is actually safe. Based on these results, entropy and the breach check each catch something different, and neither catches everything. Entropy separated the weak common passwords from the rest, and the breach check caught the few pattern-based ones that other people had already used. Most of the predictable ones still got a \`LOW\` label, though, and I can't tell from this data whether they deserve it.

What the tool doesn't measure is predictability, which would require recognizing words, years, and common substitutions. That's something I'd like to look into adding to the tool. Until then, \`LOW\` in this tool should be read as **"no known breach and high entropy"**, and not as safe, which is also why the score never goes below *10*.

The code, the password sets, and the results are in the [repository](https://github.com/n0as-ark/credential-risk-analyzer/tree/main/src).`
  },
  {title: 'Learning Network Security: Collecting Real Attack Data with a Honeypot',
slug: "collecting-attack-data-honeypot",
date: "2026-12-15",
tags: ["Networking", "Linux", "Projects", "Security"],
excerpt: "The first entry in a project on how network attacks work and how to detect them. I deploy an ICS honeypot disguised as a water utility controller, harden the server, and set it quietly collecting real attack traffic for later analysis.",
readTime: "5 min",
snippet: `sudo ufw allow OpenSSH          # port 22 (TCP)
sudo ufw allow 80/tcp           # HTTP
sudo ufw allow 102/tcp          # S7comm
sudo ufw allow 502/tcp          # Modbus
sudo ufw allow 161/udp          # SNMP
sudo ufw enable`,
content:`In my [**Credential Risk Analyzer (CRA)**](https://n0as-ark.github.io/logbook/blog/is-a-strong-password-actually-safe) project, I built a tool that scores a password's strength from a defender's perspective, combining entropy with known breach data. Having worked on the defensive side, I wanted to understand the other half of the picture, which is how attacks are actually done, and how to detect them. Specifically, I want to understand how these attacks play out on networked systems, which also reinforces what I'm currently studying for the CompTIA Network+ certification.

Over the next couple of weeks, I will be building the following:
1. **Port scanner** --> finds which ports are open on a target machine; this will teach me how attackers discover what's reachable
2. **Packet sniffer** --> captures live traffic and decodes it into structured flows
3. **Intrusion Detection System** --> watches that traffic and raises an alert when something looks like an attack
4. **Honeypot + analysis** --> an internet-exposed decoy that collects real attacks, which I'll use to test my IDS against genuine traffic. I am particularly interested in the attacks on public critical infrastructure, so I chose **Conpot**, which is an ICS/SCADA honeypot that imitates industrial control equipment to attract and observe attackers probing for systems like water utilities.


Building these will give me a hands-on view of how attacks are carried out and real practice with networking concepts I had only studied in theory.

As I kick off Day 1 of my projects, I set up Conpot first on a DigitalOcean server, deploying it as a Docker container, which keeps its dependencies self-contained and adds a layer of isolation from the host. Because it needs several weeks of exposure to collect meaningful data, I deployed it at the start of the project and let it collect data in the background while I built the detection pipeline.

During the Conpot setup, I configured the firewall to expose only the honeypot ports plus my admin SSH, so no other service on the box is reachable from the outside:
\`\`\`console
ics-honeypot:~$ sudo ufw allow OpenSSH          # port 22 (TCP)
ics-honeypot:~$ sudo ufw allow 80/tcp           # HTTP (ordinary web traffic)
ics-honeypot:~$ sudo ufw allow 102/tcp          # S7comm
ics-honeypot:~$ sudo ufw allow 502/tcp          # Modbus
ics-honeypot:~$ sudo ufw allow 161/udp          # SNMP
ics-honeypot:~$ sudo ufw enable
\`\`\`
Note: the reason for opening these five ports specifically is to make my honeypot look like a real, exposed ICS device so the scanners can reach the bait. Port 22 is an exception as it's my private admin entrance.

Separately, because Conpot is a low-interaction honeypot which only mimics responses and never hands an attacker real control of the machine, the box is isolated and secure.

I've chosen my decoy to imitate a water utility, so I needed to customize [Conpot's default template](https://github.com/mushorg/conpot) to make it look like a real device rather than an out-of-the-box decoy. This way, sophisticated scanners that would recognize and skip a default Conpot are less likely to flag mine, allowing me to get richer, less-filtered data.

\`\`\`console
ics-honeypot:~$ sudo docker exec conpot find / -name template.xml 2>/dev/null
/home/conpot/.local/lib/python3.6/site-packages/conpot-0.6.0-py3.6.egg/conpot/templates/proxy/template.xml
/home/conpot/.local/lib/python3.6/site-packages/conpot-0.6.0-py3.6.egg/conpot/templates/guardian_ast/template.xml
/home/conpot/.local/lib/python3.6/site-packages/conpot-0.6.0-py3.6.egg/conpot/templates/IEC104/template.xml
/home/conpot/.local/lib/python3.6/site-packages/conpot-0.6.0-py3.6.egg/conpot/templates/ipmi/template.xml
/home/conpot/.local/lib/python3.6/site-packages/conpot-0.6.0-py3.6.egg/conpot/templates/default/template.xml
/home/conpot/.local/lib/python3.6/site-packages/conpot-0.6.0-py3.6.egg/conpot/templates/kamstrup_382/template.xml
\`\`\`

Each line in the above output represents a different fake device:
- \`default\` - the Siemens S7-200 PLC
- \`guardian_ast\` - a fuel tank gauge
- \`kamstrup_382\` - an electricity meter
- \`IEC104\` - a power-grid device
- \`ipmi\` - server management
- \`proxy\` - a proxy

Among them, \`default\` represents a general Modbus/S7 PLC, which is exactly the kind of controller a water plant uses. So, I copied it to \`~/water-template\` folder that I created in my home directory:
\`\`\`console
ics-honeypot:~$ sudo docker cp conpot:/home/conpot/.local/lib/python3.6/site-packages/conpot-0.6.0-py3.6.egg/conpot/templates/default ~/water-template
\`\`\`

Then, in that folder, I updated the default device details to match a typical water treatment controller. I changed its name, vendor, model, and location, as well as the text that appears on its web page and what gets reported over SNMP, Modbus, and S7. I’m not sharing the exact strings here because that could let someone identify my live decoy as a honeypot, which is what I’m trying to avoid with these changes. I’ll share the details after the collection window ends.

Note: because the *default* values such as "Technodrome" are the well-known Conpot defaults, customizing them would make my decoy **less likely** to be auto-recognized as a known honeypot.

After I relaunched Conpot with the customized template, the device presented itself as a water treatment controller instead of the default Siemens device, across both its web page and its protocol responses. The collection began at 2026-12-15 10:25 UTC (5:25 AM EST).

To confirm that my Conpot is live, I probed port 502 and got the following output:
\`\`\`console
ics-honeypot:~$ nc -vz -w 3 167.xx.xxx.xxx 502
Connection to 167.xx.xxx.xxx 502 port [tcp/*] succeeded!
\`\`\`

Now, the only remaining task to call off this Conpot setup process is to make sure raw traffic is saved properly through \`tcpdump\` so it can be used later to test my IDS:
\`\`\`console
ics-honeypot:~$ sudo apt install -y tcpdump
ics-honeypot:~$ mkdir -p ~/captures
ics-honeypot:~$ sudo tee /etc/systemd/system/honeypot-capture.service > /dev/null << 'EOF'
[Unit]
Description=Honeypot packet capture
After=network.target

[Service]
ExecStart=/usr/bin/tcpdump -i eth0 -n -Z root -G 86400 -w /captures/honeypot-%%Y%%m%%d-%%H%%M%%S.pcap not port 22
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF
ics-honeypot:~$ sudo systemctl daemon-reload
ics-honeypot:~$ sudo systemctl enable --now honeypot-capture
\`\`\`

This started the packet capture running since 2026-12-15 10:57 UTC (5:57 AM EST).

The honeypot will spend the next few weeks collecting data on its own. While it does, I'll start building the tools that will later make sense of that data, beginning with a port scanner in the next post.`
  },
  {title: 'Learning Network Security: Building a Port Scanner in C',
slug: "building-a-port-scanner",
date: "2026-12-17",
tags: ["C", "Networking", "Projects", "Security"],
excerpt: "The first tool in my detection pipeline. I build a simple TCP connect scanner in C from scratch, learning sockets and C header files along the way, then test it against a service running on my own machine.",
readTime: "3 min",
snippet: `for (int port = start_port; port <= end_port; port++) {
    int sock = socket(AF_INET, SOCK_STREAM, 0);
    if (connect(sock, (struct sockaddr *)&target, sizeof(target)) == 0)
        printf("Port %d is OPEN", port);
    close(sock);
}`,
content: `As mentioned in my [previous post](https://n0as-ark.github.io/logbook/blog/collecting-attack-data-honeypot), I will start off my network security projects by building a port scanner in C. Since this is my first time writing C, I will build a simple scanner first and add more features subsequently to make it more efficient.

The version I built today checks which ports on a target machine are open, provided the target IP and a range of ports. For each port, my scanner tries to open a socket which will be its endpoint for the connection:
\`\`\`c
for(int port = start_port; port <= end_port; port++){
  int sock = socket(AF_INET, SOCK_STREAM, 0);        // open a socket(IPv4, TCP, default protocol)
        
  // if socket creation fails
  if(sock < 0){
    perror("socket");   // print error message
    continue;           //skip this port and move to the next one
  }
  ...
}        
\`\`\`

Then, it fills in the target's address and port using \`struct sockaddr_in\`:
\`\`\`c
struct sockaddr_in target;
memset(&target, 0, sizeof(target)); // zero out the address struct before filling it
target.sin_family = AF_INET;
target.sin_port = htons(port);
inet_pton(AF_INET, ip, &target.sin_addr);
\`\`\`

- Here, I used a structure type called \`struct sockaddr_in\` which is defined by the system's network headers (\`<netinet/in.h>\`). It acts like a package containing all the destination details like the family type, target's address, and port.

Lastly, it initiates a TCP connection to the target IP through a \`connect()\` call and prints that the port is open when successful. After this, the socket will be thrown away and the scanner will move on to the next port:
\`\`\`c
// connecting;
if(connect(sock, (struct sockaddr *)&target, sizeof(target)) == 0){ 
  printf("Port %d is OPEN", port);
}
        
// close the socket
close(sock);
\`\`\`

Writing this in C required a handful of header files, including \`<unistd.h>\` and \`<sys/socket.h>\`:
- \`<unistd.h>\` is a header file specific to Unix-like operating systems which gives access to the POSIX system calls
    - I used it to release each socket at the end through  \`close()\`
- \`<sys/socket.h>\` is the standard POSIX C header file that provides 
the core data structures, constants, and functions required for network
and inter-process socket programming on Unix-like operating systems
    - I used it to create each socket and to make a TCP connection through \`socket()\` and \`connect()\`

I tested the scanner safely on my own machine by starting a small dummy service on port 8080 and then running the scanner against my own machine at 127.0.0.1:
\`\`\`console
network-security-projects % python3 -m http.server 8080
\`\`\`

\`\`\`console
network-security-projects % ./scanner 127.0.0.1 8075 8085
Port 8080 is OPEN
\`\`\`

As shown above, it correctly reported port 8080 as open, and found nothing once I stopped the service.

## Wrapping Up
As this is a basic first version, it only reports open ports, scans one at a time, and completes a full connection each time. In the coming posts, I will make this faster by scanning multiple ports at once through concurrency, teach it to distinguish between closed ports and filtered ports that are hidden behind a firewall, and add a stealthier scan that sends raw packets instead of completing the entire handshake.

> 🔗 **Code:** The full implementation is available on [GitHub](https://github.com/n0as-ark/network-security-projects/blob/main/Port%20Scanners/scanner_v1.c).
> → **Next up:** [Learning Network Security: Non-Blocking Connections and Three-State Port Detection](https://n0as-ark.github.io/logbook/blog/non-blocking-three-state-port-scanner)
`,
  },
  {title: 'Learning Network Security: Non-Blocking Connections and Three-State Port Detection',
slug: "non-blocking-three-state-port-scanner",
date: "2026-12-18",
tags: ["C", "Networking", "Projects", "Security"],
excerpt: "A follow up to the first port scanner that switches from a blocking connection to a non-blocking one waited on with select(), so it can tell open, closed, and filtered ports apart without stalling on the silent ones.",
readTime: "8 min",
snippet: `int flags = fcntl(sock, F_GETFL);
fcntl(sock, F_SETFL, flags | O_NONBLOCK);

if (conn_status == -1 && errno == EINPROGRESS) {
  fd_set sock_set;
  FD_ZERO(&sock_set);
  FD_SET(sock, &sock_set);
  select(sock + 1, NULL, &sock_set, NULL, &timeout);
}
`,
content: `In the [previous post](https://n0as-ark.github.io/logbook/blog/building-a-port-scanner), I built a simple scanner which scans for an open port on the target machine given the target's IP address and a range of ports to search for. It used a **plain blocking \`connect()\`** which would wait until the connection has either succeeded, been refused, or the OS has given up, but it had two critical weaknesses:
1. **No three-state detection**: Unlike real scanners that report three states (**OPEN**, **CLOSED**, and **FILTERED**), my previous scanner can only tell whether the port is "open" (connect succeeded) versus "not open". 
    - Normally, when a port is reachable but nothing is listening on it (**CLOSED**), the target sends back a <u>RST (reset)</u> immediately. On the other hand, if a port is **FILTERED**, a firewall silently drops the packet and returns nothing.
2. **Slow down**: Because a blocking \`connect()\` leaves the timing to the OS, a **FILTERED** port returns nothing until the kernel's own connection timeout expires, which can be very long and drags down the whole scan.

The good news is, because these weaknesses are related to each other, taking control of the timing of each connection would fix both issues. More specifically, the scanner can be modified to wait a short fixed amount of time that I choose instead of letting OS decide how long to wait, and then decide based on what happened. This way, the scanner would be able to tell which of the three states each port belongs to, and reduce the overall time it takes to scan the ports.

## Blocking vs. Non-blocking
Previously, my scanner used a plain **blocking** \`connect()\`, which means the execution of the call halts right on that line and the next line of code doesn't run until the connection has either succeeded, been refused, or the OS has given up. This time, I will switch the socket in my previous scanner into a non-blocking mode using \`O_NONBLOCK\` to tell the OS to <u>"return immediately instead of waiting on this socket."</u>

\`\`\`c
// switch the socket into non-blocking mode
int flags = fcntl(sock, F_GETFL);           // read the socket's current flags
fcntl(sock, F_SETFL, flags | O_NONBLOCK);   // write the flags back with the non-blocking flag added
\`\`\`

- \`fcntl(sock, F_GETFL)\`: reads the socket's current flags
- \`fcntl(sock, F_SETFL, flags | O_NONBLOCK)\`: writes the flags back with the non-blocking flag added

Because \`connect()\` is now called on a **non-blocking** socket, it returns immediately (commonly with \`EINPROGRESS\`) while the TCP three-way handshake runs in the background:
- If it returns \`0\`, the connection succeeded instantly and the port is **OPEN**
- If it returns \`-1\`:
  - If \`errno\` is \`EINPROGRESS\`, the handshake is still running in the background
  - If \`errno\` is \`ECONNREFUSED\`, the connection is refused and the port is **CLOSED**
  - If \`errno\` is anything else, treat it as <u>not open</u>, print the error message, and move on

Once \`connect()\` returns \`-1\` with \`EINPROGRESS\`, the scanner should now essentially wait for the socket to become **writable** using \`select()\` with a preset timeout in a \`struct timeval\` (Here, a non-blocking socket becoming writable signals the <u>handshake being completed</u>).
\`\`\`c
// connecting
int conn_status = connect(sock, (struct sockaddr *)&target, sizeof(target));
const char *port_state = NULL;

if(conn_status == 0){ 
  port_state = "OPEN";
}else if(conn_status == -1){
  if(errno == EINPROGRESS){
    // wait for the socket to become writable
    ...
  }else if(errno == ECONNREFUSED){
    port_state = "CLOSED";
  }else{
    printf("Port %d error: %s\n", port, strerror(errno));
  }
}
\`\`\`

As shown above, the scanner waits for the socket to complete the handshake when \`connect()\` returns \`-1\` with \`errno\` being \`EINPROGRESS\`. This is done through \`select()\` with a set of sockets:
\`\`\`c
if(errno == EINPROGRESS){
  fd_set sock_set;            // declare the set
  FD_ZERO(&sock_set);         // clear it
  FD_SET(sock, &sock_set);    // add the socket

  // set a one-second timeout
  struct timeval timeout;
  timeout.tv_sec = TIMEOUT_SECONDS;
  timeout.tv_usec = 0;

  // wait for the socket to become writable
  int write_status = select(sock + 1, NULL, &sock_set, NULL, &timeout);
}
\`\`\`

- In this scanner, there is exactly one socket alive at a time which is created at the top of the iteration and used until the port increments. Therefore, \`sock_set\` always holds exactly one socket although it's called **a set**.
- However, since \`select()\` was designed to take care of many descriptors at once, its interface requires an \`fd_set\` which is a set of file descriptors instead of a single one. This is why \`sock_set\` was declared in the beginning of the if statement.

Taking a closer look at the \`select()\` call, it takes five arguments:
\`\`\`c
select(sock + 1, NULL, &sock_set, NULL, &timeout);
\`\`\`
- \`nfds\` - one past the highest descriptor number to check; since descriptors start at 0, \`sock + 1\` was passed
- \`readfds\` - a set to watch for becoming readable
- \`writefds\` - a set to watch for becoming writable
- \`exceptfds\` - a set to watch for exceptional conditions
- \`timeout\` - timeout value created through \`struct timeval\`

Because the purpose of this \`select()\` call is to check whether the socket has become writable or not, the \`readfds\` and \`exceptfds\` arguments are set to \`NULL\`.

Based on the return value of \`select()\`, the state of the port is determined:
- If it returns \`0\`, the set timeout period has expired silently and therefore, the port is **FILTERED**
- If the returned value is a positive number, it indicates the connection attempt has been completed. To confirm whether the connection actually succeeded, \`getsockopt()\` is called with \`SOL_SOCKET\` and \`SO_ERROR\`.

The details on the \`getsockopt()\` call are found below:
\`\`\`c
// wait for the socket to become writable
int write_status = select(sock + 1, NULL, &sock_set, NULL, &timeout);

if(write_status == 0){  // timeout expired with no answer
  port_state = "FILTERED";
}else if(write_status > 0){ // connection attempt to the port finished
  // retrieve the connect outcome off the socket
  int result;
  socklen_t len = sizeof(result);
  getsockopt(sock, SOL_SOCKET, SO_ERROR, &result, &len);

  if(result == 0){
    port_state = "OPEN";
  }else{
    port_state = "CLOSED";
  }
}
\`\`\`

- \`getsockopt(sock, SOL_SOCKET, SO_ERROR, ...)\` hands back an error code which helps determine whether the port is **OPEN** or **CLOSED**
  - If the retrieved error is \`0\`, the port is **OPEN**
  - If it's non-zero, the port is **CLOSED**

## Wrapping Up
To test the scanner, I ran it against a local target with a service listening on a known port. As expected, it reported that port as **OPEN** and the surrounding ports as **CLOSED**, and it returned almost instantly instead of waiting on the kernel's timeout. I also passed in an invalid IP address to make sure the scanner stops early with a clear message instead of quietly scanning the wrong target.

The **FILTERED** state is the hardest one to see on an ordinary machine, since it only shows up when a target silently drops the connection and returns nothing at all. The logic for it is already in place, so when \`select()\` reaches its timeout without an answer, the port is reported as **FILTERED**.

With all three states working, the scanner can now name each port as **OPEN**, **CLOSED**, or **FILTERED**, and it no longer stalls on the ones that stay silent. The one weakness left is that it still checks a single port at a time, waiting for each connection to finish before moving on to the next. In the next post, I will work on **concurrency** so that the scanner can start many connection attempts at once and watch them together with the same \`select()\` mechanism, which is where the real speed gain comes from.

> 🔗 **Code:** The full implementation is available on [GitHub](https://github.com/n0as-ark/network-security-projects/blob/main/Port%20Scanners/scanner_v2.c).
`,
  },
  {title: 'Learning Network Security: Concurrent Port Scanning with Batches and select()',
slug: "concurrent-batched-port-scanner",
date: "2026-12-23",
tags: ["C", "Networking", "Projects", "Security"],
excerpt: "Making the port scanner concurrent by starting a whole batch of non-blocking connects at once and waiting on them together with select().",
readTime: "6 min",
snippet: `for(int base = start_port; base <= end_port; base += BATCH_SIZE){
    struct conn batch[BATCH_SIZE];  // this batch's connections
    int pending_count = 0;          // number of pending connects

    for(int port = base; port < base + BATCH_SIZE && port <= end_port; port++){
        ...
    }
    ...
}
`,
content: `In my [previous post](https://n0as-ark.github.io/logbook/blog/non-blocking-three-state-port-scanner), I gave the scanner a one-second timeout that capped each connection at a maximum of one second. Compared to the very first version, which let the OS decide how long to wait, it noticeably cut down the scanner's wait time. However, if the scanner has to scan a large number of ports, say 1,000, those one-second waits start to stack up, because v2 still handles one port at a time. 

To make the scanner more efficient, **concurrency** is introduced in the new version.
This time, the way a scan is completed shifts from "create one socket, start it, wait, classify, repeat" to "create a **whole batch** of non-blocking connects at once, put the **pending ones** into an \`fd_set\`, wait on them together, classify each port, close everything, and repeat with the next batch."

Because all the non-blocking connects in a batch run during the same one-second window, the long series of one-second waits collapses into just one wait per batch. The 1,000 ports from earlier, which could take up to 1,000 seconds one at a time, now finish in only a few seconds. And scanning the full range of 65,536 ports drops from as much as 18 hours to about five minutes.

Now that the scanner deals with a batch of connects instead of a single one, a few changes were needed:
- **A new way to track many sockets**: a struct holds each connection's fd, port, and state, and an array of these structs holds the whole batch.
- **Tracking the highest descriptor**: the previous version (v2) passed \`sock + 1\` as \`nfds\` in the \`select()\` call because it had only one socket. With many sockets, the new version finds the largest **fd** in the batch and passes \`max_fd + 1\`.
- **A deadline for the whole batch instead of a fresh timeout per call**: because the scanner now calls \`select()\` more than once in its wait phase, and \`select()\` returns as soon as any socket is ready, each batch gets a single deadline, and every \`select()\` call is given only the remaining time. (Because I'm working on macOS, \`select()\` doesn't reduce the timeout value automatically, so the remaining time has to be recomputed on each pass.)
- **A batch size that stays under both the count limit (\`ulimit\`) and number limit (\`FD_SETSIZE\`)**

To begin with, I chose a batch size of 200, so the first batch scans ports 1-200, the second batch scans 201-400, and so on. To make this work, the **port loop** from the previous version now sits inside an outer loop that steps through the range one batch at a time:
\`\`\`c
for(int base = start_port; base <= end_port; base += BATCH_SIZE){
    struct conn batch[BATCH_SIZE];  // this batch's connections
    int count = 0;                  // how many sockets actually created
    int pending_count = 0;          // number of pending connects

    // start a non-blocking connect for each port in this batch
    for(int port = base; port < base + BATCH_SIZE && port <= end_port; port++){
        ...
    }
    ...
}
\`\`\`

The other major change is in the **wait phase**, where the scanner now stores all the **pending connects** in a set and waits on them together until the deadline. Since each batch gets a one-second budget, the scanner computes the remaining time on every pass, which is what the \`select()\` call needs. Here is the wait phase with more details:
\`\`\`c
void wait_batch(struct conn *batch, int count, int pending_count){
    struct timeval start;
    gettimeofday(&start, NULL);

    while(pending_count > 0){
        // calculate the remaining time
        struct timeval now;
        gettimeofday(&now, NULL);
        long elapsed_us = (now.tv_sec - start.tv_sec) * 1000000L
                        + (now.tv_usec - start.tv_usec);
        long remaining_us = TIMEOUT_SECONDS * 1000000L - elapsed_us;
        if(remaining_us <= 0) break;

        struct timeval timeout;
        timeout.tv_sec = remaining_us / 1000000;
        timeout.tv_usec = remaining_us % 1000000;

        // build a set from every pending socket
        fd_set sock_set;
        FD_ZERO(&sock_set);
        int max_fd = 0;
        for(int i = 0; i < count; i++){
            if(batch[i].state == NULL){
                FD_SET(batch[i].fd, &sock_set);
                if(batch[i].fd > max_fd) max_fd = batch[i].fd;
            }
        }

        int ready = select(max_fd + 1, NULL, &sock_set, NULL, &timeout);
        if(ready == 0) break;

        if(ready > 0){
            for(int i = 0; i < count; i++){
                if(batch[i].state == NULL && FD_ISSET(batch[i].fd, &sock_set)){
                    batch[i].state = socket_outcome(batch[i].fd);
                    pending_count--;
                }
            }
        }
    }

    // leftovers (silent pending) are filtered
    for(int i = 0; i < count; i++)
        if(batch[i].state == NULL)
            batch[i].state = "FILTERED";
}
\`\`\`
Notes:
- \`max_fd\` keeps track of the highest descriptor number in the set so that \`select()\` scans far enough to check every pending socket.
- any socket still pending after the one-second window is marked **FILTERED**, since neither a RST nor an acceptance ever came back.

Since there are now many ports to report and many sockets to close, both are handled in a loop:
\`\`\`c
void report_and_close(struct conn *batch, int count){
    for(int i = 0; i < count; i++){
        printf("Port %d is %s\n", batch[i].port, batch[i].state);
        close(batch[i].fd);
    }
}
\`\`\`

Putting all of this in \`main()\` would have made it long and hard to follow, so I split the code into a few functions to keep the overall structure clean.

## Wrapping Up

I tested this version the same way as the last one, against a local target running a known service, and confirmed it still reports **OPEN**, **CLOSED**, and **FILTERED** correctly, this time across several batches once the port range is larger than the batch size. The invalid-IP check from the previous version carries over and still stops the program early on a bad address.

The real gain in this version is speed, and it only shows up when ports are **FILTERED**, since those are the ones that force the full one-second wait. On a target with **FILTERED** ports, the earlier version waits a second for each one in turn, while this version waits once per batch for all of them together. For a range with many **FILTERED** ports, that is the difference between minutes and seconds.

With concurrency in place, the scanner does what I set out to build, covering a wide range of ports quickly, telling the three states apart, and staying within the system's limits by working in batches. In the next post, I will move from probing a target to inspecting the traffic itself and start building a packet sniffer.

> 🔗 **Code:** The full implementation is available on [GitHub](https://github.com/n0as-ark/network-security-projects/blob/main/Port%20Scanners/scanner_v3.c).
`,
  },
  {title: 'Learning Network Security: Building a Packet Sniffer with libpcap',
slug: "packet-sniffer-libcap",
date: "2026-12-28",
tags: ["C", "Networking", "Projects", "Security"],
excerpt: "Building a small packet sniffer in C with libpcap that reads each packet off the wire and prints its source, destination, and protocol.",
readTime: "8 min",
snippet: `// open a live capture session that captures whole packets
pcap_t *handle = pcap_open_live(device, MAX_PACKET, 1, TIMEOUT_MS, errbuf);
  if(handle == NULL){
    fprintf(stderr, "Could not open %s: %s", device, errbuf);
    return 1;
  }
`,
content: `In my [previous post](https://n0as-ark.github.io/logbook/blog/concurrent-batched-port-scanner), I finished the port scanner, which probes a target to find out which of its ports are open. This time I am moving in the other direction, from sending probes to a target to watching the traffic that is already flowing. The project is a packet sniffer, a program that captures packets off the network and prints out what it sees. In a way it is a small version of tcpdump, the tool I have been using to watch traffic on my honeypot.

To capture packets I used **libpcap**, the same library tcpdump itself is built on. It handles the low-level work of pulling packets off an interface, which lets me focus on reading them and making sense of what is there.

## How a packet is laid out

To pull a packet apart, I first had to understand how one is laid out. A packet is a set of nested headers, like envelopes inside envelopes. The outermost is the Ethernet header, inside it sits the IP header, and inside that sits the transport header for TCP or UDP, followed by the data:
\`\`\`
byte 0                      byte 14                      byte 14 + IP header length
|                           |                            |
+---------------------------+----------------------------+----------------+------+
|      Ethernet header      |         IP header          | TCP/UDP header | data |
|        (14 bytes)         |        (20+ bytes)         |                |      |
+---------------------------+----------------------------+----------------+------+
| dst MAC | src MAC | type |
|   6 B   |   6 B   |  2 B |
\`\`\`
The Ethernet header is always exactly 14 bytes, made of three parts:
- 6 bytes for the destination MAC address
- 6 bytes for the source MAC address
- 2 bytes for the EtherType

Because that header is a fixed size, the IP header always begins 14 bytes into the packet, which is a number my code relies on later. The EtherType field tells me what is inside the frame, where \`0x0800\` means **IPv4**.

## Opening the interface

To begin with, I open a capture session on a network interface. An interface is the point where the computer connects to a network, like \`en0\` for wifi. I take the interface name from the command line and open it with \`pcap_open_live\`:
\`\`\`c
char errbuf[PCAP_ERRBUF_SIZE];  // libpcap writes any error message here

pcap_t *handle = pcap_open_live(device, MAX_PACKET, 1, TIMEOUT_MS, errbuf);

if(handle == NULL){
  fprintf(stderr, "Could not open %s: %s\n", device, errbuf);
  return 1;
}

if(pcap_datalink(handle) != DLT_EN10MB){
  fprintf(stderr, "Only Ethernet interfaces are supported (%s is not one).\n", device);
  pcap_close(handle);
  return 1;
}
\`\`\`
\`pcap_open_live\` returns a handle I use for everything after. Its arguments are:
- **device**: the interface name
- **MAX_PACKET**: the snapshot length, 65535, which is large enough to capture whole packets
- **1**: promiscuous mode turned on
- **TIMEOUT_MS**: a read timeout in milliseconds
- **errbuf**: a buffer where libpcap writes the reason if the call fails

The check with \`pcap_datalink\` confirms the interface is **Ethernet**. This matters because my parsing assumes the <u>fixed 14-byte Ethernet header</u>, and that assumption only holds for an Ethernet link. An interface like loopback uses a different header format, so I bail out rather than misread it.

## Capturing and reading each packet

With the interface open, \`pcap_loop\` runs the capture loop and calls my function once for every packet:
\`\`\`c
pcap_loop(handle, 0, got_packet, NULL);     // 0 means capture forever
\`\`\`
I do not write the loop myself. I hand \`pcap_loop\` my function and it calls it back for each packet, a pattern called a **callback**. The callback has a fixed shape that libpcap requires:
\`\`\`c
void got_packet(u_char *user, const struct pcap_pkthdr *header, const u_char *packet){
  // frame begins with the Ethernet header
  struct ether_header *eth = (struct ether_header *)packet;

  // only handle IPv4; skip everything else
  if(ntohs(eth->ether_type) != ETHERTYPE_IP)
    return;

  // IP header sits right after the 14-byte Ethernet header
  struct ip *ip_hdr = (struct ip *)(packet + 14);

  // identify the protocol
  const char *protocol;
  switch(ip_hdr->ip_p){
    case IPPROTO_TCP:   protocol = "TCP"; break;
    case IPPROTO_UDP:   protocol = "UDP"; break;
    case IPPROTO_ICMP:  protocol = "ICMP"; break;
    default:            protocol = "other"; break;
  }

  // print source first, then destination
  // each inet_ntoa result is used before the next call overwrites its shared buffer
  printf("%s -> ", inet_ntoa(ip_hdr->ip_src));
  printf("%s  [%s]\n", inet_ntoa(ip_hdr->ip_dst), protocol);
}
\`\`\`
The three arguments come from libpcap:
- **user**: an optional pointer I passed through and do not use
- **header**: metadata about the capture, such as the timestamp and length
- **packet**: a pointer to the raw bytes of the packet

Note: those raw bytes use the type \`u_char\`, which is an **unsigned** one-byte value, so each byte reads as a plain number from 0 to 255. A plain char can be signed on some systems, which would make a byte above 127 read as a negative number and quietly break the parsing, so unsigned is the right choice for data off the wire.

I parse each layer by pointing a struct at the right spot in the bytes, so its fields line up with the real header. I point a \`struct ether_header\` at the start and read the EtherType, running it through \`ntohs\` first because the value is stored in network byte order while my machine is not. If it is not IPv4 I return and skip the packet. Otherwise I move 14 bytes past the Ethernet header, point a \`struct ip\` there, and read the source address, destination address, and protocol. The addresses come out through \`inet_ntoa\`, which turns the binary address into a readable string. One small trap is that \`inet_ntoa\` reuses a single internal buffer, so calling it twice in one printf would make both ends print the same address. Printing the source and destination in two separate steps avoids that.

## Testing it

I compiled the sniffer and ran it with the following lines:
\`\`\`console
gcc sniffer_v1.c -o sniffer -lpcap
sudo ./sniffer en0
\`\`\`
Then, to create traffic, I used \`curl\` and \`ping\` in a second terminal while the sniffer was running.

The result was what I intended. Running \`sudo ./sniffer en0\` and making a few requests produced lines like these, each showing the source address, the destination address, and the protocol:
\`\`\`console
192.168.1.72 -> 142.250.80.46   [TCP]
142.250.80.46 -> 192.168.1.72   [TCP]
192.168.1.72 -> 192.168.1.1     [UDP]
\`\`\`
- The TCP lines were the handshake and data for the web request
- The UDP lines were background traffic such as DNS. 

The protocols were labeled correctly and the addresses matched what I expected, so the sniffer was reading the headers properly.

## Wrapping Up

This first version captures packets off an interface and prints the source, destination, and protocol for every IPv4 packet it sees. It is a small tool, but it already shows the core of how a sniffer works, which is opening an interface, letting libpcap hand over each packet, and reading the layered headers by pointing structs at the right offsets. In the next post, I will parse the TCP and UDP headers to pull out the ports, so each line shows which service the traffic is going to, not just which machines are talking.

> 🔗 **Code:** The full implementation is available on [GitHub](https://github.com/n0as-ark/network-security-projects/blob/main/Packet%20Sniffers/sniffer_v1.c).
`,
  },
  {title: 'Learning Network Security: Reading TCP and UDP Ports from Packets',
slug: "packet-sniffer-ports",
date: "2026-12-29",
tags: ["C", "Networking", "Projects", "Security"],
excerpt: "The second version of the packet sniffer parses the TCP and UDP headers to pull out the source and destination ports, so each line shows which service the traffic is for and not just which machines are talking.",
readTime: "5 min",
snippet: `struct ip *ip_hdr = (struct ip *)(packet + 14);
// ip_hl is measured in 32-bit words
int ip_header_len = ip_hdr->ip_hl * 4;
// transport header start
const u_char *transport = packet + 14 + ip_header_len;
`,
content: `In my [previous post](https://n0as-ark.github.io/logbook/blog/packet-sniffer-libcap), I built a packet sniffer that captures live traffic and prints the source, destination, and protocol for every IPv4 packet it sees. This time I wanted the sniffer to show more than just which machines are talking, so my plan was to parse the TCP and UDP headers and pull out the ports. Since ICMP and other protocols have no ports, their output stays the same as in v1.

The first change was in how I find the transport header. In v1 I reached the IP header with a fixed \`packet + 14\`, because the Ethernet header is always 14 bytes. The transport header is trickier, because it sits after the IP header, and the IP header is not a fixed size. So I had to compute the IP header length and add it to the offset:
\`\`\`c
int ip_header_len = ip_hdr->ip_hl * 4;
const u_char *transport = packet + 14 + ip_header_len;      // transport header start
\`\`\`
- The \`ip_hl\` field (the "header length") is measured in **32-bit words**, not bytes, so the actual byte length is \`ip_hl * 4\`

The rest of the changes are all inside the \`got_packet\` function:
\`\`\`c
int src_port = 0, dst_port = 0;
bool has_ports = false;

// identify the protocol
const char *protocol;
switch(ip_hdr->ip_p){
  case IPPROTO_TCP:   {
    protocol = "TCP"; 
    struct tcphdr *tcp_hdr = (struct tcphdr *)transport;
    src_port = ntohs(tcp_hdr->th_sport);
    dst_port = ntohs(tcp_hdr->th_dport);
    has_ports = true; 
    break;
  }
  case IPPROTO_UDP:   {
    protocol = "UDP"; 
    struct udphdr *udp_hdr = (struct udphdr *)transport;
    src_port = ntohs(udp_hdr->uh_sport);
    dst_port = ntohs(udp_hdr->uh_dport);
    has_ports = true; 
    break;
  }
  case IPPROTO_ICMP:  protocol = "ICMP"; break;
  default:            protocol = "other"; break;
}
\`\`\`
- \`src_port\` and \`dst_port\` are filled in only when the protocol is **TCP** or **UDP**
- \`has_ports\` records whether this packet has ports, so the print step knows which format to use

Finally, I changed the output so TCP and UDP lines include the ports while the others stay as they were:
\`\`\`c
// print source first, then destination
// each inet_ntoa result is used before the next call overwrites its shared buffer
if(has_ports){
  // print "src_ip:src_port -> dst_ip:dst_port    [protocol]"
  printf("%s:%d -> ", inet_ntoa(ip_hdr->ip_src), src_port);
  printf("%s:%d   [%s]\n", inet_ntoa(ip_hdr->ip_dst), dst_port, protocol);

}else{
  // print "src_ip -> dst_ip    [protocol]"
  printf("%s -> ", inet_ntoa(ip_hdr->ip_src));
  printf("%s  [%s]\n", inet_ntoa(ip_hdr->ip_dst), protocol);
}
\`\`\`

## Testing it
Similar to how I tested my v1, I compiled and ran the new sniffer, then generated traffic to confirm it handles each protocol correctly. The output looked like this:
\`\`\`console
192.168.200.104:63352 -> 160.79.104.10:443   [TCP]
180.182.54.1:53 -> 192.168.200.104:22382   [UDP]
8.8.8.8 -> 192.168.200.104  [ICMP]
\`\`\`
- Port numbers showed up as intended for TCP and UDP
- Only the source and destination addresses were shown for ICMP, with no ports

## Wrapping Up
With this change the sniffer shows the ports, so each line now tells me which service the traffic is for and not just which machines are involved. Seeing :443 on a web request or :53 on a DNS lookup makes the output much more useful, since the port is often what identifies what is actually happening. The main thing I took from this version was how the headers stack, where a fixed Ethernet header leads into a variable length IP header, and how I have to read one header to find where the next one begins. In the next post, I will add a filter so the sniffer can capture only the traffic I care about, such as a single port or host, rather than everything on the interface.

> 🔗 **Code:** The full implementation is available on [GitHub](https://github.com/n0as-ark/network-security-projects/blob/main/Packet%20Sniffers/sniffer_v2.c).
 `,
  },
  {title: 'Learning Network Security: Filtering Packets with a BPF',
slug: "packet-sniffer-filter",
date: "2026-12-30",
tags: ["C", "Networking", "Projects", "Security"],
excerpt: "The third version of the packet sniffer adds an optional BPF filter, so it can capture only the traffic you ask for, such as a single port, host, or protocol, using the same expression syntax as tcpdump.",
readTime: "3 min",
snippet: `if(pcap_compile(handle, &fp, filter, 1, PCAP_NETMASK_UNKNOWN) == -1){
  fprintf(stderr, "Filter error: %s", pcap_geterr(handle));
  pcap_close(handle);
  return 1;
}
`,
content: `In my [previous post](https://n0as-ark.github.io/logbook/blog/packet-sniffer-ports), I modified the sniffer to show the port numbers for TCP and UDP packets. That made the output more informative than v1, which only showed the source, destination, and protocol. But while testing, I kept running into a problem where my TCP lines got buried under a flood of background UDP traffic from my machine. To cut through that noise and watch only the traffic I care about, I decided to add a filter.

Because the filter is optional, the program can now accept either 2 or 3 arguments. This change requires the usage message in the main function to change as well:
\`\`\`c
if(argc != 2 && argc != 3){  // need an interface, with an optional filter
  fprintf(stderr, "Usage: %s <interface> [filter]\n", argv[0]);
  return 1;
}
const char *device = argv[1];   // interface name
const char *filter = (argc == 3) ? argv[2] : NULL;      // optional filter
\`\`\`
The filter comes in as \`argv[2]\` when it is given, and \`filter\` is left as \`NULL\` when it is not, which is how the rest of the code knows whether to apply one.

## Applying the filter

With the filter read from the arguments, the next step is to actually apply it. A filter here is a **BPF** (Berkeley Packet Filter), a small program that runs in the kernel and decides which packets get passed up to my program. So the filtering happens before packets ever reach my code, which is the same mechanism **tcpdump** uses. I apply it only when a filter was given:
\`\`\`c
// apply a filter if it was provided
if(filter != NULL){
  struct bpf_program fp;

  if(pcap_compile(handle, &fp, filter, 1, PCAP_NETMASK_UNKNOWN) == -1){
    fprintf(stderr, "Filter error: %s\n", pcap_geterr(handle));
    pcap_close(handle);
    return 1;
  }
  if(pcap_setfilter(handle, &fp) == -1){
    fprintf(stderr, "Filter error: %s\n", pcap_geterr(handle));
    pcap_close(handle);
    return 1;
  }
        
  pcap_freecode(&fp);     // free the memory allocated for the compiled filter
}
\`\`\`
- \`pcap_compile\` turns the filter string into a compiled program stored in \`fp\`
- \`pcap_setfilter\` applies that program to the capture handle
- \`pcap_freecode\` frees the compiled program once it is set

If either step fails, I print the reason with \`pcap_geterr\`, which is how these calls report their errors, and exit. The whole block is guarded by \`if(filter != NULL)\`, so running without a filter still captures everything, exactly like v2.
Nothing in \`got_packet\` changed, since the filter only decides which packets arrive, not how I read them.

## Testing it
I built and ran the sniffer with a few different filters to confirm each one narrows the capture correctly. Running it with a port filter and making a web request over HTTP showed only the matching traffic:
\`\`\`console
Packet Sniffers % sudo ./sniffer en0 "tcp port 80"
192.168.200.104:63501 -> 93.184.216.34:80   [TCP]
93.184.216.34:80 -> 192.168.200.104:63501   [TCP]
\`\`\`
Everything that would normally scroll past, especially the UDP background, was gone. Filtering on \`icmp\` while running \`ping\` showed only the ICMP lines, and running with no filter at all still captured everything like before. I also tried a nonsense filter to confirm the error handling, and the program printed the error and exited instead of running:
\`\`\`console
Packet Sniffers % sudo ./sniffer en0 "not a real filter"
Filter error: can't parse filter expression: syntax error
\`\`\`

## Wrapping Up
The filter turns the sniffer into something I can point at a specific question. Instead of capturing everything and losing the traffic I want in the background noise, I can ask for a single port, host, or protocol, using the same expression syntax I already know from **tcpdump**. That finally fixes the problem I hit back in the previous versions. The main thing I took from this version is how much of the work can happen down in the kernel before a packet ever reaches my code, which is simpler and more efficient than sorting it out by hand.

> 🔗 **Code:** The full implementation is available on [GitHub](https://github.com/n0as-ark/network-security-projects/blob/main/Packet%20Sniffers/sniffer_v3.c).
 > → **Next up:** [Learning Network Security: Comparing My Scanner and Sniffer to nmap and tcpdump](https://n0as-ark.github.io/logbook/blog/scanner-and-sniffer-vs-nmap-tcpdump)`,
  },
  {title: 'Learning Network Security: Comparing My Scanner and Sniffer to nmap and tcpdump',
slug: "scanner-and-sniffer-vs-nmap-tcpdump",
date: "2026-12-31",
tags: ["C", "Networking", "Projects", "Security"],
excerpt: "I measured my port scanner and packet sniffer against nmap and tcpdump, timing them, checking their accuracy, and comparing what they captured.",
readTime: "5 min",
snippet: `python3 -m http.server 8080 --bind 127.0.0.1
for i in $(seq 1 10); do
  /usr/bin/time -p ./scanner 127.0.0.1 1 10000 >/dev/null
done 2> my_scanner_times.txt
`,
content: `Over the past few weeks I built a port scanner and a packet sniffer in C, each across three versions. Once they worked, I wanted to know how they compared to the tools people actually use, nmap for scanning and tcpdump for capture. I did not expect to match tools that have been developed for decades, but I wanted a concrete measurement of where mine stand and some sense of why. Since my background is in statistics, I ran repeated trials instead of single runs and looked at the spread as well as the average.

## My scanner against nmap

### Speed

I scanned ports 1 through 10000 on my own machine (127.0.0.1), ten times with each tool, and timed every run.

- My scanner: mean 0.094s, standard deviation 0.016
- nmap: mean 0.129s, standard deviation 0.024

My scanner was faster and a little more consistent. I did not trust that at first, so it is worth explaining why it happened before anyone reads too much into it.

Loopback is the easiest target a scanner like mine can get. Every port on 127.0.0.1 either accepts the connection right away or refuses it right away with a reset, so nothing is ever silently dropped and my scanner never waits on a timeout. Waiting on timeouts is where a simple connect scanner usually loses its time, and this test never puts it in that position. nmap, meanwhile, is doing a lot that I am not, including host discovery, service lookups, adaptive timing, and retransmission. On a local scan none of that helps, but it is what lets nmap stay reliable on real networks where packets get filtered or dropped.

So I won this benchmark under the conditions that suited me best. On a remote network with filtered ports and packet loss I would expect the result to flip, because nmap's timing logic would start to matter and my fixed one second timeout would start to hurt. The measurement is real, but it only describes the easy case.

The difference did hold up, at least. About 0.035 seconds separated the two tools, which is several times larger than the run to run variation in either one, so it was consistent across all ten trials rather than down to a single fast run.

### Accuracy

A fast scan is worthless if it reports the wrong ports, so I also compared what each tool found open, and both landed on the same four:
\`\`\`console
Port 5000 is OPEN
Port 7000 is OPEN
Port 8021 is OPEN
Port 8080 is OPEN
\`\`\`

\`\`\`console
5000/tcp open  upnp
7000/tcp open  afs3-fileserver
8021/tcp open  ftp-proxy
8080/tcp open  http-proxy
\`\`\`

The only difference is that nmap attached a service name to each port and I did not. That looks like nmap knowing more, and usually it does, but these particular labels deserve a second look. I ran it as a plain connect scan with no version detection, so the names come from a static port table rather than from anything nmap checked. Some are wrong for my machine. 5000 and 7000 are macOS Control Center and AirPlay, and 8080 was the Python web server I had started myself. My scanner does not try to name anything. It tells me the port is reachable and leaves it there. nmap is still more useful, since even an approximate label helps, but the labels are guesses here, and I would rather say so than let the output look more authoritative than it is.

## My sniffer against tcpdump

### Completeness

For the sniffer, the first thing I wanted to know was whether it actually sees every packet or misses some without showing it.

I ran my sniffer and tcpdump at the same time, both filtering for ICMP, and sent a hundred pings through. Both recorded 204 packets. My sniffer missed nothing that tcpdump caught.

This number did not come out cleanly at first, and I think the reason is worth noting. On my first attempts the sniffer showed 123 packets against tcpdump's 200, and I assumed it was dropping traffic. However, when I sent the output to a file, C buffered it, holding lines in memory and writing them in large blocks, and when I stopped the program with Ctrl C the last block was never flushed. The packets were captured but never written, so one line to turn buffering off fixed it and the counts matched on the next run:
\`\`\`c
setvbuf(stdout, NULL, _IONBF, 0);
\`\`\`

I only caught this because tcpdump disagreed with me. On its own my sniffer looked like it was working, and I would have trusted a count that was wrong with nothing to flag it.

### Protocol distribution

Once I trusted the counts, I let the sniffer run on ordinary traffic for a while and sorted what it saw by protocol.

- TCP: 553 packets (45.7%)
- UDP: 644 packets (53.3%)
- ICMP: 12 packets (1.0%)

Every packet landed in one of the three, with nothing left over, which told me the parsing was handling all of it. What surprised me was that UDP came out ahead of TCP. I had expected TCP to dominate, since that is what I associate with the web, but much of that traffic has shifted to UDP through QUIC and HTTP/3, alongside DNS and the usual background service chatter. I cannot say which application sent which packet, so I am only reporting the split I saw, but it fits how traffic is actually shaped now better than my assumption did.

## Takeaway

The analysis gave me a better sense of how far my versions are from the tools people actually use.

Mine do fine in the easy cases, when the traffic is light and nothing is being filtered or dropped. The gap is everything those cases leave out, like filtered ports, packet loss, and the long list of awkward conditions that nmap and tcpdump have handled for years. That is where their extra complexity goes, and running my own versions next to them is what made the reason for that complexity clear to me.

The comparison also did two things I did not plan for. It found a bug in my code by disagreeing with it, and it corrected an assumption I had about what normal traffic even looks like. For a project meant mainly to teach me, that was more useful than the benchmark.
`,
  },
];
