// !Using Higher-Order Functions.

// *Method 2 You can use any one>>
const asyncHandler = (requestHandler) =>{
    return (req, res, next) => {
        Promise.resolve(requestHandler(req,res,next)).
        catch((err) => next(err))
    }
}

export default asyncHandler

//* We might be using middleware So , we are passing the next parameter