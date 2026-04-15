# ===================problem=====================
import threading
# import time
# from time import sleep
# counter = 0
arr=list()
# def increment():
#     global counter
#     for _ in range(100000):
#         v = counter 
#         arr.append('hi')
#         v = v + 1
#         arr.append('hi')
#         counter = v

# # Création de 3 threads
# threads = [threading.Thread(target=increment) for _ in range(3)]

# for t in threads:
#     t.start()

# for t in threads:
#     t.join()

# expected = 3 * 100000
# print(f"Résultat final : {counter}")
# print(f"Attendu       : {expected}")
# print(f"Perte de données : {expected - counter}")

# #================solution part1================
counter = 0
lock = threading.Lock()

def increment():
    global counter
    for _ in range(100000):
        with lock:
            arr.append('hi')
            arr.append('hi')
            counter += 1

t1 = threading.Thread(target=increment)
t2 = threading.Thread(target=increment)

t1.start()
t2.start()
t1.join()
t2.join()

print(f"Final counter: {counter}")
print(f"Expected: 200000")

# #=======================solution part2==================

def main():
    counter = 0
    flag = [False, False]
    turn = 0
    
    def lock_acquire(me):
        nonlocal turn 
        other = 1 - me
        flag[me] = True
        turn = other
        while flag[other] and turn == other:
            pass
    
    def lock_release(me):
        flag[me] = False
    
    def thread_func(me):
        nonlocal counter
        for _ in range(100000):
            lock_acquire(me)
            counter += 1
            lock_release(me)
    
    t1 = threading.Thread(target=thread_func, args=(0,))
    t2 = threading.Thread(target=thread_func, args=(1,))
    
    t1.start()
    t2.start()
    t1.join()
    t2.join()
    
    return counter

for i in range(5):
    result = main()
    print(f"Run {i+1}: {result}")

#===================solution part3=======================

import threading


semaphore = threading.Semaphore(1)  
counter = 0

def increment():
    global counter
    for _ in range(100000):
        semaphore.acquire()  
        arr.append('hi')

        counter += 1        
        arr.append('hi')

        semaphore.release()  

t1 = threading.Thread(target=increment)
t2 = threading.Thread(target=increment)

t1.start()
t2.start()
t1.join()
t2.join()

print(f"Result: {counter}")  