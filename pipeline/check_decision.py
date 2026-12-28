"""Independent synthetic reference calculations. No application imports."""
from fractions import Fraction as F

def check_values():
    # -10..30 rising, 0..200 falling, full value between 8 and 12 of 20
    utilities = [F(30,40), F(80,200), F(2,8)]
    assert [100*u for u in utilities] == [75,40,25]
    total = sum(w*u for w,u in zip([50,F(75,2),F(25,2)], utilities))
    assert total == F(445,8)
    assert 100*utilities[0]**2 == F(225,4)
    print("Reference points",float(total))

if __name__ == "__main__":
    check_values()

def verify_allocation():
    # Independent MILP in package counts T,W,J,O and two activation binaries.
    import numpy as np
    from scipy.optimize import Bounds, LinearConstraint, milp, linprog
    cost = [3,4,1.5,1,0,0]
    staff = [3,2,2,2,0,0]
    # T <= 2 zT, W <= zW, zT + zW <= 1, J <= 2 O
    A=[cost, staff, [1,0,0,0,-2,0], [0,1,0,0,0,-1], [0,0,0,0,1,1], [0,0,1,-2,0,0]]
    for budget in [8.5,7.65,9.35,.9]:
        sol=milp([-48,-58,-24,-12,0,0],integrality=np.ones(6),
            bounds=Bounds([0,0,0,1,0,0],[2,1,2,1,1,1]),
            constraints=LinearConstraint(A,-np.inf,[budget,9,0,0,1,0]))
        print("MILP",budget,sol.status,sol.x,sol.fun)
        if budget==8.5:
            assert abs(sol.fun+118)<1e-8 and np.allclose(sol.x[:4],[0,1,2,1])
        if budget==.9: assert sol.status==2
    lp=linprog([-5,-9],A_ub=[[3,4]],b_ub=[9],bounds=[(0,3),(0,1)])
    assert abs(lp.fun+F(52,3))<1e-9
    print("Divisible",lp.x,-lp.fun)

def compare():
    # Raw direct arithmetic. Costs in thousands, staffed months and 0–4 ratings.
    youth=[(600,900,4,8),(400,800,2,4),(150,400,3,2),(0,0,0,0)]
    def points(row,w):
        k,n,q,t=row
        return sum(x*y for x,y in zip(w,[1-F(k,800),F(n,1000),F(q,4),1-F(t,12)]))
    for weights in [[20,45,25,10],[55,15,10,20],[10,20,60,10]]:
        print("Stakeholders",[float(points(r,weights)) for r in youth])
    x,y=youth[:2]
    other=points(x,[0,45,25,10])-points(y,[0,45,25,10])
    print("Switch T/W",float(100*other/(other+20)))
    # Pairwise raw price and reach check using a sorted cost sweep
    best=-1
    for k,n,_,_ in sorted(youth+[(500,700,3,4)]):
        if n<=best:print("Dominated",k,n)
        best=max(best,n)

if __name__=="__main__":
    compare()
    verify_allocation()
