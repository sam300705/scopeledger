"""Small-N mathematical checks. No file or study input."""
from math import comb, fsum
from statistics import median
from fractions import Fraction


def rate(count, eligible):
    if not all(type(x) is int for x in (count,eligible)) or not 0<=count<=eligible:
        raise ValueError('counts')
    return Fraction(count,eligible) if eligible else None


def paired_time(pairs):
    if not pairs or any(x is None for pair in pairs for x in pair):
        return None
    if any(type(x) is not int or x<=0 for pair in pairs for x in pair):
        raise ValueError('invalid time')
    return median([b-a for a,b in pairs])


def upper(k,n,tail):
    """Invert Bin(n,p) CDF at tail, retaining upper bracket."""
    if not (type(k) is int and type(n) is int and 0<=k<=n<=36 and n and 0<tail<.5):
        raise ValueError('domain')
    if k==n:
        return 1.
    low,high = 0.,1.
    for _ in range(64):
        p = (low+high)/2
        cdf = fsum(comb(n,i)*p**i*(1-p)**(n-i) for i in range(k+1))
        if cdf>tail:
            low = p
        else:
            high = p
    return high


def contrast(a_only,b_only,n,adjusted=False):
    """Difference A minus B, subtract opposite exact component endpoints."""
    rate(a_only,n)
    rate(b_only,n)
    if a_only+b_only>n or type(adjusted) is not bool:
        raise ValueError('pair')
    if not n:
        return None
    tail = .00625 if adjusted else .0125
    low = 1-upper(n-a_only,n,tail)-upper(b_only,n,tail)
    high = upper(a_only,n,tail)-(1-upper(n-b_only,n,tail))
    return Fraction(a_only-b_only,n),max(-1.,low),min(1.,high)


if __name__=='__main__':
    for adjust in (False,True):
        print('Adjusted' if adjust else 'Ordinary')
        for n in (24,30,36):
            print(n,format(contrast(0,0,n,adjust)[2],'.4%'))
        print('First under 15%',next(n for n in range(1,37) if contrast(0,0,n,adjust)[2]<.15))
